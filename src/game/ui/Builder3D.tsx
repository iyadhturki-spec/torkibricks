import { useRef, useState } from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';

import type { Brick, PieceKind } from '@/domain/challenges';
import { BrickView, brick as brickColors, Button, Chunky, color, IconButton, space, Txt, type BrickColor } from '@/design';
import { useT } from '@/i18n';

import { isFree, isLand, PLATE, replaced, turned, whyNot, type Piece } from '../build3d';
import { KIND_SIZES } from '../catalogue';
import { joined, MODEL_MAX, toModel } from '../shelf';
import { click, nope, unclick } from '../sound';
import type { Builder3DProps } from './Builder3D.types';
import { Table3D } from './Table3D';
import type { TableNote } from './Table3D.types';

const NO_LAND: Brick[] = [];

/**
 * The 3D building table with its controls: choose a piece, turn it, tap where it goes.
 * The build itself is kept here. The table (Table3D) draws it and reports what the fingers do.
 */
export function Builder3D({ colors, sizes, initial, onChange, locked, height = 380, fixed, water, actors, walk, onWalkDone, blocked, scenery, effect, limit, kinds, size = PLATE, night, photo, ground, extras, shelf, onTop }: Builder3DProps) {
  const { t } = useT();
  const screen = useWindowDimensions().height;
  // In the phone app a touch on the table never scrolls the page, so the table must leave room beside it for a finger.
  const tall = Platform.OS === 'web' ? height : Math.min(height, Math.max(220, Math.round(screen * 0.6)));
  const [bricks, setBricks] = useState<Brick[]>(initial ?? []);
  // The brick that was just put down, so the table can let it fall and settle once.
  const [drop, setDrop] = useState<string | null>(null);
  const [past, setPast] = useState<Brick[][]>([]);
  const [mode, setMode] = useState<string>(sizes.length > 0 ? 'add' : 'move');
  const extra = extras?.find((e) => e.id === mode);
  const [option, setOption] = useState<Record<string, string>>({});
  const chosen = extra ? (option[extra.id] ?? extra.options?.[0]?.id) : undefined;
  const [model, setModel] = useState(0);
  const canAdd = sizes.length > 0;
  const started = useRef((initial ?? []).length);
  const [piece, setPiece] = useState<Piece>({ color: colors[0], w: sizes[0]?.[1] ?? 2, d: sizes[0]?.[0] ?? 2 });
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState<TableNote | null>(null);
  const land = fixed ?? NO_LAND;

  const commit = (next: Brick[], pick: string | null, dropped: string | null, placed = true) => {
    setPast((p) => [...p.slice(-30), bricks]);
    setDrop(dropped);
    if (placed) click();
    else unclick();
    setBricks(next);
    setPicked(pick);
    setNote(null);
    onChange?.(next);
  };
  const pick = (id: string | null) => {
    setPicked(id);
    setNote(null);
  };
  /** Say why something did not work; `wrong` adds the soft "not there" sound. */
  const say = (why: TableNote, wrong?: boolean) => {
    if (wrong) nope();
    setNote(why);
  };

  const pickedBrick = bricks.find((b) => b.id === picked);
  const turnPiece = () => {
    if (pickedBrick) {
      const world = [...land, ...bricks];
      const next = replaced(world, pickedBrick.id, { turn: true }, size, onTop);
      if (next === world) return setNote('stuck');
      const why = whyNot(world, next.find((b) => b.id === pickedBrick.id)!, blocked, pickedBrick.id);
      if (why) return say(why, true);
      commit(next.filter((b) => !isLand(b.id)), pickedBrick.id, pickedBrick.id);
    }
    setPiece(turned(piece));
  };
  const remove = () => {
    if (!pickedBrick) return;
    if (!isFree(bricks, pickedBrick.id)) return setNote('stuck');
    commit(bricks.filter((b) => b.id !== pickedBrick.id), null, null, false);
  };
  const undo = () => {
    const before = past[past.length - 1];
    if (!before) return;
    setPast(past.slice(0, -1));
    setBricks(before);
    setPicked(null);
    setDrop(null);
    onChange?.(before);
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
      <Table3D
        bricks={bricks}
        drop={drop}
        picked={picked}
        mode={mode}
        piece={piece}
        spot={extra ? { drag: extra.drag } : undefined}
        stampModel={mode === 'shelf' ? shelf?.models[model] : undefined}
        full={limit !== undefined && bricks.length - started.current >= limit}
        onCommit={commit}
        onPick={pick}
        onNote={say}
        onSpot={(cell) => extra?.onSpot(cell, chosen)}
        onPhoto={click}
        locked={locked}
        height={tall}
        fixed={fixed}
        water={water}
        ground={ground}
        actors={actors}
        blocked={blocked}
        walk={walk}
        onWalkDone={onWalkDone}
        scenery={scenery}
        effect={effect}
        size={size}
        night={night}
        photo={photo}
        onTop={onTop}
      />

      <Txt variant="label" center tint={note === 'kept' ? color.goDeep : note ? color.stopDeep : color.inkSoft} testID="b3d-hint">
        {hint}
      </Txt>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center', opacity: locked ? 0.35 : 1 }}>
        {canAdd ? <Button label={t('game.b3d.add')} icon="plus" tone={mode === 'add' ? 'ink' : 'card'} onPress={() => { setMode('add'); setNote(null); setPicked(null); }} testID="b3d-add" /> : null}
        <Button label={t('game.b3d.move')} tone={mode === 'move' ? 'ink' : 'card'} onPress={() => { setMode('move'); setNote(null); setPicked(null); }} testID="b3d-move" />
        {(extras ?? []).map((e) => (
          <Button key={e.id} label={e.label} tone={mode === e.id ? 'ink' : 'card'} onPress={() => { setMode(e.id); setNote(null); setPicked(null); }} testID={`b3d-extra-${e.id}`} />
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
