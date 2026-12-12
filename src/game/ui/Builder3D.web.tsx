import { createElement, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { BRICK, heightOf, type Brick, type PieceKind } from '@/domain/challenges';
import { BrickView, brick as brickColors, Button, Chunky, color, IconButton, radius, space, Txt, type BrickColor } from '@/design';
import { useT } from '@/i18n';

import { holds, isFree, landing, landingOnTop, PLATE, replaced, turned, type Piece } from '../build3d';
import { KIND_SIZES } from '../catalogue';
import { joined, MODEL_MAX, stamp, toModel } from '../shelf';
import { click, nope, unclick } from '../sound';
import { BrickScene, type Pointed } from '../three/scene';
import type { Builder3DProps } from './Builder3D.types';

const NO_LAND: Brick[] = [];
const isLand = (id?: string) => Boolean(id && id.startsWith('land:'));
let nextId = 1;
const newId = () => `b${Date.now().toString(36)}${nextId++}`;

function Arrow({ turn }: { turn: number }) {
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24" style={{ transform: [{ rotate: `${turn}deg` }] }}>
      <Path d="M12 19V6M6 11l6-6 6 6" stroke={color.ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** The 3D building table with its controls: choose a piece, turn it, tap where it goes. */
export function Builder3D({ colors, sizes, initial, onChange, locked, height = 380, fixed, water, actors, walk, onWalkDone, blocked, scenery, effect, limit, kinds, size = PLATE, night, photo, ground, extras, shelf, onTop }: Builder3DProps) {
  const land3 = onTop ? landingOnTop : landing;
  const { t } = useT();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<BrickScene | null>(null);
  const [failed, setFailed] = useState(false);
  const [bricks, setBricks] = useState<Brick[]>(initial ?? []);
  const [past, setPast] = useState<Brick[][]>([]);
  const [mode, setMode] = useState<string>(sizes.length > 0 ? 'add' : 'move');
  const extra = extras?.find((e) => e.id === mode);
  const [option, setOption] = useState<Record<string, string>>({});
  const [model, setModel] = useState(0);
  const canAdd = sizes.length > 0;
  const started = useRef((initial ?? []).length);
  const [piece, setPiece] = useState<Piece>({ color: colors[0], w: sizes[0]?.[1] ?? 2, d: sizes[0]?.[0] ?? 2 });
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  // The brick that was just put down, so the scene can let it fall and settle once.
  const dropped = useRef<string | null>(null);
  const [carried, setCarried] = useState<Brick[] | null>(null);

  // The scene's event handlers must always see the latest state.
  const land = fixed ?? NO_LAND;
  const chosen = extra ? (option[extra.id] ?? extra.options?.[0]?.id) : undefined;
  const stampModel = mode === 'shelf' ? shelf?.models[model] : undefined;
  const live = useRef({ bricks, mode, piece, picked, locked, land, blocked, limit, extra, chosen, stampModel });
  live.current = { bricks, mode, piece, picked, locked, land, blocked, limit, extra, chosen, stampModel };
  /** A brick may not land on a character: not on his feet, not on his head. */
  const clear = useCallback((spot: Omit<Brick, 'id'>, ignoreId?: string) => {
    // A character needs his own cell free, two bricks high.
    const hit = (live.current.blocked ?? []).some(
      (c) => c.x >= spot.x && c.x < spot.x + spot.w && c.y >= spot.y && c.y < spot.y + spot.d && spot.z < c.layer + 2 * BRICK && spot.z + heightOf(spot) > c.layer,
    );
    // A piece must grip: on the table or on studs. Tiles and slopes are smooth on top.
    const loose = !hit && !holds([...live.current.land, ...live.current.bricks], spot, ignoreId);
    if (hit || loose) {
      nope();
      setCarried(null);
      setNote(hit ? 'busy' : 'smooth');
    }
    return !hit && !loose;
  }, []);
  const walked = useRef(onWalkDone);
  walked.current = onWalkDone;

  const changed = useRef(onChange);
  changed.current = onChange;

  const commit = useCallback((next: Brick[], pick: string | null, placed = true) => {
    setPast((p) => [...p.slice(-30), live.current.bricks]);
    dropped.current = placed ? pick : null;
    if (placed) click();
    else unclick();
    setCarried(null);
    setBricks(next);
    setPicked(pick);
    setNote(null);
    changed.current?.(next);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let scene: BrickScene;
    try {
      scene = new BrickScene(canvas, size);
    } catch {
      setFailed(true);
      return;
    }
    sceneRef.current = scene;
    (globalThis as { __torkiScene?: BrickScene }).__torkiScene = scene;
    const fit = () => scene.resize(canvas.clientWidth, canvas.clientHeight);
    fit();
    const watcher = new ResizeObserver(fit);
    watcher.observe(canvas);

    scene.setEvents({
      canDrag: (id) => !live.current.locked && !isLand(id) && isFree(live.current.bricks, id),
      onDragMove: (id, hit) => {
        const s = live.current;
        const b = s.bricks.find((x) => x.id === id);
        if (!b || !hit) return;
        scene.setGhost(null);
        setPicked(id);
        setCarried(s.bricks.map((x) => (x.id === id ? { ...b, ...land3([...s.land, ...s.bricks], b, hit, id, size) } : x)));
      },
      onDragEnd: (id, hit) => {
        const s = live.current;
        const b = s.bricks.find((x) => x.id === id);
        if (!b || !hit) return setCarried(null);
        const spot = land3([...s.land, ...s.bricks], b, hit, id, size);
        if (spot.x === b.x && spot.y === b.y && spot.z === b.z) return setCarried(null);
        if (!clear(spot, id)) return;
        // Put down by hand: let go of it, so the next touch is free to choose any brick.
        commit(s.bricks.map((x) => (x.id === id ? { ...b, ...spot } : x)), null);
        dropped.current = id;
      },
      onHover: (hit: Pointed | null) => {
        const s = live.current;
        if (s.locked || !hit || s.extra || s.mode === 'shelf') return scene.setGhost(null);
        if (s.mode === 'add') return scene.setGhost(land3([...s.land, ...s.bricks], s.piece, hit, undefined, size));
        const b = s.bricks.find((x) => x.id === s.picked);
        scene.setGhost(b && hit.brickId !== b.id ? land3([...s.land, ...s.bricks], b, hit, b.id, size) : null);
      },
      onView: (v) => setView((old) => (Math.abs(old.x - v.x) + Math.abs(old.y - v.y) > 0.2 ? { x: v.x, y: v.y } : old)),
      onTap: (tapped: Pointed | null) => {
        const s = live.current;
        if (s.locked || !tapped) return;
        if (s.extra) return s.extra.onSpot({ x: Math.max(0, Math.min(size - 1, Math.floor(tapped.x))), y: Math.max(0, Math.min(size - 1, Math.floor(tapped.y))) }, s.chosen);
        // Land is something to build on, never something to pick up.
        const hit = isLand(tapped.brickId) ? { ...tapped, brickId: undefined } : tapped;
        if (s.mode === 'shelf') {
          if (!s.stampModel) return;
          const base = newId();
          const put = stamp([...s.land, ...s.bricks], s.stampModel, hit, size, (i) => `${base}-${i}`);
          // Not on a friend, and only where it grips.
          const free = put && !put.some((p) => (s.blocked ?? []).some((c) => c.x >= p.x && c.x < p.x + p.w && c.y >= p.y && c.y < p.y + p.d && p.z < c.layer + 2 * BRICK && p.z + heightOf(p) > c.layer));
          if (!put || !free) {
            nope();
            return setNote('noRoom');
          }
          commit([...s.bricks, ...put], null);
          return;
        }
        if (s.mode === 'add') {
          if (s.limit !== undefined && s.bricks.length - started.current >= s.limit) {
            nope();
            return setNote('limit');
          }
          const id = newId();
          const spot = land3([...s.land, ...s.bricks], s.piece, hit, undefined, size);
          if (!clear(spot)) return;
          commit([...s.bricks, { id, ...spot }], id);
          return;
        }
        // Move mode: tap a brick to pick it up, then tap where it should go.
        if (hit.brickId && hit.brickId !== s.picked) {
          if (isFree(s.bricks, hit.brickId)) {
            setPicked(hit.brickId);
            setNote(null);
            return;
          }
          if (!s.picked) {
            nope();
            return setNote('stuck');
          }
        }
        const b = s.bricks.find((x) => x.id === s.picked);
        if (!b) return;
        // A second tap on the brick in hand: changed my mind, let go of it.
        if (hit.brickId === b.id) {
          setPicked(null);
          setNote(null);
          return scene.setGhost(null);
        }
        const spot = land3([...s.land, ...s.bricks], b, hit, b.id, size);
        if (!clear(spot, b.id)) return;
        // Once it is put down the hand is empty again: no shadow follows, and any brick can be chosen next.
        commit(s.bricks.map((x) => (x.id === b.id ? { ...b, ...spot } : x)), null);
        dropped.current = b.id;
        scene.setGhost(null);
      },
    });
    return () => {
      watcher.disconnect();
      scene.dispose();
      sceneRef.current = null;
    };
  }, [commit, clear, size]);

  useEffect(() => {
    sceneRef.current?.setBricks(carried ?? bricks, picked, carried ? null : dropped.current);
    if (!carried) dropped.current = null;
  }, [bricks, picked, carried]);

  useEffect(() => {
    if (locked) sceneRef.current?.setGhost(null);
  }, [locked]);

  useEffect(() => {
    sceneRef.current?.setTerrain(land);
  }, [land]);
  useEffect(() => {
    sceneRef.current?.setWater(water ?? []);
  }, [water]);
  useEffect(() => {
    sceneRef.current?.setGround(ground ?? []);
  }, [ground]);
  useEffect(() => {
    sceneRef.current?.setNight(Boolean(night));
  }, [night]);
  const paints = Boolean(extra?.drag);
  useEffect(() => {
    sceneRef.current?.setPainting(paints);
    if (extra) {
      sceneRef.current?.setGhost(null);
      setPicked(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paints, extra?.id]);
  const takePhoto = () => {
    const url = sceneRef.current?.snapshot();
    if (!url || !photo) return;
    // The picture goes straight to this device's own downloads. Nothing is sent anywhere.
    const link = document.createElement('a');
    link.href = url;
    link.download = photo;
    link.click();
    click();
  };
  // Inside the phone app the table lives in a web view, which cannot save a file this way.
  const canPhoto = Boolean(photo) && !(globalThis as { ReactNativeWebView?: unknown }).ReactNativeWebView;
  useEffect(() => {
    sceneRef.current?.setScenery(scenery ?? null);
  }, [scenery]);
  useEffect(() => {
    sceneRef.current?.setActors(actors ?? []);
  }, [actors]);
  const effectKey = effect?.key;
  useEffect(() => {
    if (effect) sceneRef.current?.burst(effect, effect.kind);
    // Only a new key starts a new shower.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectKey]);
  const walkKey = walk?.key;
  useEffect(() => {
    if (!walk) return;
    sceneRef.current?.walk(walk.actorId, walk.path, () => walked.current?.());
    // Only a new key starts a new walk.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walkKey]);

  // A big table: where the view is, for the little map.
  const big = size > PLATE;
  const [view, setView] = useState({ x: size / 2, y: size / 2 });
  const mapRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = mapRef.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    const cell = canvas.width / size;
    g.fillStyle = '#63C79A';
    g.fillRect(0, 0, canvas.width, canvas.height);
    for (const c of ground ?? []) {
      g.fillStyle = brickColors[c.color].top;
      g.fillRect(c.x * cell, c.y * cell, cell, cell);
    }
    // Seen from straight above: the lowest pieces first, so the top ones show.
    for (const b of [...land, ...bricks].sort((a, c) => a.z - c.z)) {
      g.fillStyle = brickColors[b.color].top;
      g.fillRect(b.x * cell, b.y * cell, b.w * cell, b.d * cell);
    }
    g.fillStyle = '#6FC3EE';
    for (const w of water ?? []) if (!land.some((b) => w.x >= b.x && w.x < b.x + b.w && w.y >= b.y && w.y < b.y + b.d)) g.fillRect(w.x * cell, w.y * cell, cell, cell);
    // A ring where the child is looking.
    g.lineWidth = 3;
    g.strokeStyle = '#FFFFFF';
    g.beginPath();
    g.arc(view.x * cell, view.y * cell, 7, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.5;
    g.strokeStyle = color.ink;
    g.beginPath();
    g.arc(view.x * cell, view.y * cell, 9, 0, Math.PI * 2);
    g.stroke();
  }, [bricks, land, water, ground, view, size, big]);
  const goTo = (e: { clientX: number; clientY: number; currentTarget: HTMLCanvasElement; buttons?: number; type: string }) => {
    if (e.type === 'pointermove' && !e.buttons) return;
    const r = e.currentTarget.getBoundingClientRect();
    sceneRef.current?.lookAt(((e.clientX - r.left) / r.width) * size, ((e.clientY - r.top) / r.height) * size);
  };

  const pickedBrick = bricks.find((b) => b.id === picked);
  const nudge = (along: 'right' | 'away', sign: 1 | -1) => {
    if (!pickedBrick) return;
    const axes = sceneRef.current?.screenAxes() ?? { right: [1, 0], away: [0, -1] };
    const [dx, dy] = axes[along];
    const world = [...land, ...bricks];
    const next = replaced(world, pickedBrick.id, { dx: dx * sign, dy: dy * sign }, size, onTop);
    if (next === world) return setNote('stuck');
    if (!clear(next.find((b) => b.id === pickedBrick.id)!, pickedBrick.id)) return;
    commit(next.filter((b) => !isLand(b.id)), pickedBrick.id);
  };
  const turnPiece = () => {
    if (pickedBrick) {
      const world = [...land, ...bricks];
      const next = replaced(world, pickedBrick.id, { turn: true }, size, onTop);
      if (next === world) return setNote('stuck');
      if (!clear(next.find((b) => b.id === pickedBrick.id)!, pickedBrick.id)) return;
      commit(next.filter((b) => !isLand(b.id)), pickedBrick.id);
    }
    setPiece(turned(piece));
  };
  const remove = () => {
    if (!pickedBrick) return;
    if (!isFree(bricks, pickedBrick.id)) return setNote('stuck');
    commit(bricks.filter((b) => b.id !== pickedBrick.id), null, false);
  };
  const undo = () => {
    const before = past[past.length - 1];
    if (!before) return;
    setPast(past.slice(0, -1));
    setBricks(before);
    setPicked(null);
    changed.current?.(before);
  };

  const kind: PieceKind = piece.kind ?? 'brick';
  const offered = kind === 'brick' ? sizes : KIND_SIZES[kind];
  const pickKind = (k: PieceKind) => {
    const s = (k === 'brick' ? sizes : KIND_SIZES[k])[0];
    setPiece({ color: piece.color, w: s[1], d: s[0], ...(k === 'brick' ? {} : { kind: k }), ...(k === 'slope' ? { face: 0 as const } : {}) });
  };
  const swatch = colors.length > 12 ? 40 : 52;
  const sameSize = (s: [number, number]) => Math.min(piece.w, piece.d) === s[0] && Math.max(piece.w, piece.d) === s[1];
  const group = shelf && pickedBrick ? joined(bricks, pickedBrick.id) : [];
  const keep = () => {
    if (!shelf || group.length === 0) return;
    if (shelf.models.length >= shelf.room) return setNote('shelfFull');
    if (group.length > MODEL_MAX) return setNote('tooBig');
    shelf.onSave(toModel(group));
    click();
    setNote('kept');
  };
  const hint = note === 'noRoom' ? t('game.b3d.noRoom') : note === 'shelfFull' ? t('game.b3d.shelfFull') : note === 'tooBig' ? t('game.b3d.tooBig') : note === 'kept' ? t('game.b3d.kept') : mode === 'shelf' && !note ? t(shelf && shelf.models.length > 0 ? 'game.b3d.shelfHint' : 'game.b3d.shelfEmpty') : note === 'smooth' ? t('game.b3d.smooth') : note === 'limit' ? t('game.b3d.limit') : note === 'busy' ? t('game.b3d.busy') : note === 'stuck' ? t('game.b3d.stuck') : extra ? extra.hint : mode === 'add' ? t('game.b3d.addHint') : pickedBrick ? t('game.b3d.moveHint2') : t('game.b3d.moveHint');

  return (
    <View style={{ gap: space.md }}>
      <View style={{ height, borderRadius: radius.lg, overflow: 'hidden', direction: 'ltr', backgroundImage: 'radial-gradient(120% 90% at 50% 20%, #F4FBFF 0%, #D6ECFB 55%, #BCDDF5 100%)', ...(night ? { backgroundImage: 'radial-gradient(120% 90% at 50% 20%, #3B4A8C 0%, #232B5C 55%, #141937 100%)' } : {}) } as never}>
        {failed ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.lg }}>
            <Txt center tint={color.inkSoft}>
              {t('game.b3d.noWebgl')}
            </Txt>
          </View>
        ) : (
          createElement('canvas', { ref: canvasRef, 'data-testid': 'b3d-canvas', style: { width: '100%', height: '100%', display: 'block', cursor: 'pointer' } })
        )}
        <View style={{ position: 'absolute', top: space.sm, left: space.sm, flexDirection: 'row', gap: space.sm }}>
          <IconButton icon="undo" label={t('game.b3d.viewLeft')} onPress={() => sceneRef.current?.turn(-1)} testID="b3d-view-left" />
          <View style={{ transform: [{ scaleX: -1 }] }}>
            <IconButton icon="undo" label={t('game.b3d.viewRight')} onPress={() => sceneRef.current?.turn(1)} testID="b3d-view-right" />
          </View>
        </View>
        {big && !failed ? (
          <>
            <View style={{ position: 'absolute', top: space.sm, right: space.sm, flexDirection: 'row', gap: space.sm }}>
              <IconButton icon="plus" label={t('game.b3d.nearer')} onPress={() => sceneRef.current?.nearer(true)} testID="b3d-nearer" />
              <IconButton icon="minus" label={t('game.b3d.further')} onPress={() => sceneRef.current?.nearer(false)} testID="b3d-further" />
              <IconButton icon="home" label={t('game.b3d.home')} onPress={() => sceneRef.current?.home()} testID="b3d-home" />
              {canPhoto ? <IconButton icon="camera" label={t('game.b3d.photo')} onPress={takePhoto} testID="b3d-photo" /> : null}
            </View>
            <View style={{ position: 'absolute', left: space.sm, bottom: space.sm, borderRadius: 14, borderWidth: 3, borderColor: color.white, overflow: 'hidden' }}>
              {createElement('canvas', {
                ref: mapRef,
                width: 192,
                height: 192,
                'data-testid': 'b3d-map',
                role: 'img',
                'aria-label': t('game.b3d.map'),
                onPointerDown: goTo,
                onPointerMove: goTo,
                style: { width: 96, height: 96, display: 'block', touchAction: 'none', cursor: 'pointer' },
              })}
            </View>
          </>
        ) : null}
        {pickedBrick && !locked ? (
          <View style={{ position: 'absolute', right: space.sm, bottom: space.sm, width: 156, height: 156 }}>
            {(
              [
                ['away', 1, 0, 52, 0],
                ['right', 1, 90, 104, 52],
                ['away', -1, 180, 52, 104],
                ['right', -1, 270, 0, 52],
              ] as const
            ).map(([along, sign, turn, left, top]) => (
              <Pressable
                key={turn}
                onPress={() => nudge(along, sign)}
                accessibilityRole="button"
                accessibilityLabel={`${t('game.b3d.nudge')} ${turn}`}
                testID={`b3d-nudge-${turn}`}
                style={({ pressed }) => ({
                  position: 'absolute',
                  left,
                  top,
                  width: 52,
                  height: 52,
                  borderRadius: 18,
                  backgroundColor: pressed ? color.quiet : color.white,
                  borderBottomWidth: pressed ? 0 : 4,
                  borderColor: color.line,
                  alignItems: 'center',
                  justifyContent: 'center',
                })}>
                <Arrow turn={turn} />
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <Txt variant="label" center tint={note === 'kept' ? color.goDeep : note ? color.stopDeep : color.inkSoft} testID="b3d-hint">
        {hint}
      </Txt>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center', opacity: locked ? 0.35 : 1 }}>
        {canAdd ? <Button label={t('game.b3d.add')} icon="plus" tone={mode === 'add' ? 'ink' : 'card'} onPress={() => { setMode('add'); setNote(null); setPicked(null); }} testID="b3d-add" /> : null}
        <Button label={t('game.b3d.move')} tone={mode === 'move' ? 'ink' : 'card'} onPress={() => { setMode('move'); setNote(null); setPicked(null); sceneRef.current?.setGhost(null); }} testID="b3d-move" />
        {(extras ?? []).map((e) => (
          <Button key={e.id} label={e.label} tone={mode === e.id ? 'ink' : 'card'} onPress={() => { setMode(e.id); setNote(null); }} testID={`b3d-extra-${e.id}`} />
        ))}
        {shelf ? <Button label={t('game.b3d.shelf')} tone={mode === 'shelf' ? 'ink' : 'card'} onPress={() => { setMode('shelf'); setNote(null); setPicked(null); }} testID="b3d-shelf" /> : null}
        {shelf && pickedBrick && mode === 'move' ? <Button label={t('game.b3d.keep')} icon="star" tone="warn" onPress={keep} testID="b3d-keep" /> : null}
        <Button label={t('game.b3d.turn')} icon="swap" tone="card" onPress={turnPiece} testID="b3d-turn" />
        <Button label={t('game.b3d.remove')} icon="trash" tone="card" disabled={!pickedBrick} onPress={remove} testID="b3d-remove" />
        <Button label={t('common.undo')} icon="undo" tone="card" disabled={past.length === 0} onPress={undo} testID="b3d-undo" />
      </View>

      {mode === 'shelf' && shelf && shelf.models.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center', direction: 'ltr' }}>
          {shelf.models.map((m, i) => (
            <Chunky key={i} tone={model === i ? 'warn' : 'card'} onPress={() => setModel(i)} accessibilityRole="radio" accessibilityState={{ selected: model === i }} accessibilityLabel={`${t('game.b3d.shelf')} ${i + 1}`} testID={`b3d-model-${i}`} faceStyle={{ padding: 6, width: 92, height: 84, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 80 }}>
                <BrickView items={m.map((brick, n) => ({ brick: { ...brick, id: `m${n}` }, isNew: false }))} dimOld={false} height={68} />
              </View>
            </Chunky>
          ))}
          <IconButton icon="trash" label={t('game.b3d.removeModel')} onPress={() => { shelf.onRemove(model); setModel(0); }} testID="b3d-model-remove" />
        </View>
      ) : null}
      {extra?.options ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center' }}>
          {extra.options.map((o) => (
            <Chunky
              key={o.id}
              tone={chosen === o.id ? 'ink' : 'card'}
              onPress={() => setOption({ ...option, [extra.id]: o.id })}
              accessibilityRole="radio"
              accessibilityState={{ selected: chosen === o.id }}
              testID={`b3d-option-${o.id}`}
              faceStyle={{ paddingVertical: 8, paddingHorizontal: 12, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              {o.swatch ? <View style={{ width: 22, height: 22, borderRadius: 7, backgroundColor: o.swatch, borderWidth: 2, borderColor: color.line }} /> : null}
              <Txt variant="label" tint={chosen === o.id ? color.white : color.ink}>
                {o.label}
              </Txt>
            </Chunky>
          ))}
        </View>
      ) : null}
      {mode === 'add' ? (
        <View style={{ gap: space.sm, opacity: locked ? 0.35 : 1 }}>
          {kinds && kinds.length > 1 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, justifyContent: 'center' }}>
              {kinds.map((k) => (
                <Chunky key={k} tone={kind === k ? 'ink' : 'card'} onPress={() => pickKind(k)} accessibilityRole="radio" accessibilityState={{ selected: kind === k }} testID={`b3d-kind-${k}`} faceStyle={{ paddingVertical: 6, paddingHorizontal: 12 }}>
                  <Txt variant="label" tint={kind === k ? color.white : color.ink}>
                    {t(`game.b3d.kinds.${k}`)}
                  </Txt>
                </Chunky>
              ))}
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center', direction: 'ltr' }}>
            {colors.map((c: BrickColor) => (
              <Pressable
                key={c}
                onPress={() => setPiece({ ...piece, color: c })}
                accessibilityRole="radio"
                accessibilityState={{ selected: piece.color === c }}
                accessibilityLabel={t(`board.colors.${c}`) as string}
                testID={`b3d-color-${c}`}
                style={{
                  width: swatch,
                  height: swatch,
                  borderRadius: swatch / 2,
                  opacity: c.startsWith('clear') ? 0.6 : 1,
                  backgroundColor: brickColors[c].top,
                  borderWidth: piece.color === c ? 5 : 2,
                  borderColor: piece.color === c ? color.ink : brickColors[c].dark,
                }}
              />
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center', direction: 'ltr' }}>
            {offered.map((s) => (
              <Chunky
                key={s.join('x')}
                tone={sameSize(s) ? 'ink' : 'card'}
                onPress={() => setPiece({ ...piece, w: s[1], d: s[0] })}
                accessibilityRole="radio"
                accessibilityState={{ selected: sameSize(s) }}
                accessibilityLabel={`${s[0]}x${s[1]}`}
                testID={`b3d-size-${s[0]}x${s[1]}`}
                style={{ width: 92 }}
                faceStyle={{ padding: 6, alignItems: 'center' }}>
                <View style={{ width: '100%', height: 48 }}>
                  <BrickView
                    items={[{ brick: { id: 's', x: 0, y: 0, z: 0, w: s[1], d: s[0], color: piece.color, ...(kind === 'brick' ? {} : { kind }) }, isNew: false }]}
                    dimOld={false}
                    height={48}
                    scaleBox={{ width: 150, height: 90 }}
                  />
                </View>
                <Txt variant="label" tint={sameSize(s) ? color.white : color.inkSoft}>
                  {s[0]}×{s[1]}
                </Txt>
              </Chunky>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
