import { createElement, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Brick } from '@/domain/challenges';
import { brick as brickColors, color, IconButton, radius, space, Txt } from '@/design';
import { useT } from '@/i18n';

import { isFree, isLand, landing, landingOnTop, onFriend, PLATE, replaced, whyNot } from '../build3d';
import { stamp } from '../shelf';
import { BrickScene, type Pointed } from '../three/scene';
import type { Table3DProps } from './Table3D.types';

const NO_LAND: Brick[] = [];
let nextId = 1;
const newId = () => `b${Date.now().toString(36)}${nextId++}`;

function Arrow({ turn }: { turn: number }) {
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24" style={{ transform: [{ rotate: `${turn}deg` }] }}>
      <Path d="M12 19V6M6 11l6-6 6 6" stroke={color.ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/**
 * The table itself: the 3D drawing, the touches on it and the buttons that float over it.
 * It keeps no build of its own. Every change is handed to Builder3D (`onCommit`), which hands the
 * new build back. In the phone app this part runs in a web view and Builder3D outside it, so
 * everything passed in must be plain data, and functions may only be top-level props.
 */
export function Table3D({ bricks, drop, picked, mode, piece, spot: spotting, stampModel, full, onCommit, onPick, onNote, onSpot, onPhoto, locked, height, fixed, water, actors, walk, onWalkDone, blocked, scenery, effect, size = PLATE, night, photo, ground, onTop, guides, onGuide, party }: Table3DProps) {
  const land3 = onTop ? landingOnTop : landing;
  const { t } = useT();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<BrickScene | null>(null);
  const [failed, setFailed] = useState(false);
  // The build as it looks while a brick is being dragged.
  const [carried, setCarried] = useState<Brick[] | null>(null);
  // The build whose newest brick has already been shown falling into place.
  const settled = useRef(bricks);

  // The scene's event handlers must always see the latest state.
  const land = fixed ?? NO_LAND;
  const latest = { bricks, mode, piece, picked, locked, land, blocked, full, spotting, stampModel, onCommit, onPick, onNote, onSpot, onGuide };
  const live = useRef(latest);
  live.current = latest;
  /** A piece may not land on a character, and it must grip. */
  const clear = useCallback((spot: Omit<Brick, 'id'>, ignoreId?: string) => {
    const s = live.current;
    const why = whyNot([...s.land, ...s.bricks], spot, s.blocked, ignoreId);
    if (why) {
      setCarried(null);
      s.onNote(why, true);
    }
    return !why;
  }, []);
  const walked = useRef(onWalkDone);
  walked.current = onWalkDone;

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
        if (s.picked !== id) s.onPick(id);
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
        // It stays drawn where the finger left it until the new build comes back.
        s.onCommit(s.bricks.map((x) => (x.id === id ? { ...b, ...spot } : x)), null, id);
      },
      onHover: (hit: Pointed | null) => {
        const s = live.current;
        if (s.locked || !hit || s.spotting || s.mode === 'shelf') return scene.setGhost(null);
        if (s.mode === 'add') return scene.setGhost(land3([...s.land, ...s.bricks], s.piece, hit, undefined, size));
        const b = s.bricks.find((x) => x.id === s.picked);
        scene.setGhost(b && hit.brickId !== b.id ? land3([...s.land, ...s.bricks], b, hit, b.id, size) : null);
      },
      onGuide: (i) => live.current.onGuide?.(i),
      onView: (v) => setView((old) => (Math.abs(old.x - v.x) + Math.abs(old.y - v.y) > 0.2 ? { x: v.x, y: v.y } : old)),
      onTap: (tapped: Pointed | null) => {
        const s = live.current;
        if (s.locked || !tapped) return;
        if (s.spotting) return s.onSpot({ x: Math.max(0, Math.min(size - 1, Math.floor(tapped.x))), y: Math.max(0, Math.min(size - 1, Math.floor(tapped.y))) });
        // Land is something to build on, never something to pick up.
        const hit = isLand(tapped.brickId) ? { ...tapped, brickId: undefined } : tapped;
        if (s.mode === 'shelf') {
          if (!s.stampModel) return;
          const base = newId();
          const put = stamp([...s.land, ...s.bricks], s.stampModel, hit, size, (i) => `${base}-${i}`);
          // Not on a friend, and only where it grips.
          if (!put || put.some((p) => onFriend(p, s.blocked))) {
            return s.onNote('noRoom', true);
          }
          s.onCommit([...s.bricks, ...put], null, null);
          return;
        }
        if (s.mode === 'add') {
          if (s.full) return s.onNote('limit', true);
          const id = newId();
          const spot = land3([...s.land, ...s.bricks], s.piece, hit, undefined, size);
          if (!clear(spot)) return;
          s.onCommit([...s.bricks, { id, ...spot }], id, id);
          return;
        }
        // Move mode: tap a brick to pick it up, then tap where it should go.
        if (hit.brickId && hit.brickId !== s.picked) {
          if (isFree(s.bricks, hit.brickId)) {
            s.onPick(hit.brickId);
            return;
          }
          if (!s.picked) return s.onNote('stuck', true);
        }
        const b = s.bricks.find((x) => x.id === s.picked);
        if (!b) return;
        // A second tap on the brick in hand: changed my mind, let go of it.
        if (hit.brickId === b.id) {
          s.onPick(null);
          return scene.setGhost(null);
        }
        const spot = land3([...s.land, ...s.bricks], b, hit, b.id, size);
        if (!clear(spot, b.id)) return;
        // Once it is put down the hand is empty again: no shadow follows, and any brick can be chosen next.
        s.onCommit(s.bricks.map((x) => (x.id === b.id ? { ...b, ...spot } : x)), null, b.id);
        scene.setGhost(null);
      },
    });
    return () => {
      watcher.disconnect();
      scene.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clear, size]);

  // The new build has come back: the dragged picture is no longer needed.
  useEffect(() => setCarried(null), [bricks]);
  useEffect(() => {
    const fresh = !carried && settled.current !== bricks;
    sceneRef.current?.setBricks(carried ?? bricks, picked, fresh ? drop : null);
    if (!carried) settled.current = bricks;
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
  const paints = Boolean(spotting?.drag);
  useEffect(() => sceneRef.current?.setPainting(paints), [paints]);
  useEffect(() => sceneRef.current?.setGhost(null), [mode]);
  const takePhoto = () => {
    const url = sceneRef.current?.snapshot();
    if (!url || !photo) return;
    // The picture goes straight to this device's own downloads. Nothing is sent anywhere.
    const link = document.createElement('a');
    link.href = url;
    link.download = photo;
    link.click();
    onPhoto();
  };
  // Inside the phone app the table lives in a web view, which cannot save a file this way.
  const canPhoto = Boolean(photo) && !(globalThis as { ReactNativeWebView?: unknown }).ReactNativeWebView;
  useEffect(() => {
    sceneRef.current?.setScenery(scenery ?? null);
  }, [scenery]);
  useEffect(() => {
    sceneRef.current?.setActors(actors ?? []);
  }, [actors]);
  useEffect(() => sceneRef.current?.setGuides(guides ?? []), [guides]);
  useEffect(() => {
    if (party) sceneRef.current?.celebrate();
  }, [party]);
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
    if (next === world) return onNote('stuck');
    if (!clear(next.find((b) => b.id === pickedBrick.id)!, pickedBrick.id)) return;
    onCommit(next.filter((b) => !isLand(b.id)), pickedBrick.id, pickedBrick.id);
  };

  return (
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
        <IconButton icon="orbit" label={t('game.b3d.viewRight')} onPress={() => sceneRef.current?.turn(1)} testID="b3d-view-right" />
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
  );
}
