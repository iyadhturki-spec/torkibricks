import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import type { Brick, PieceKind } from '@/domain/challenges';
import { BrickView, brick as brickColors, Chunky, color, Icon, type IconName, IconButton, space, Txt, type BrickColor } from '@/design';
import { useT } from '@/i18n';

import { isFree, isLand, PLATE, replaced, turned, whyNot, type Piece } from '../build3d';
import { KIND_SIZES } from '../catalogue';
import { joined, MODEL_MAX, toModel } from '../shelf';
import { click, nope, unclick } from '../sound';
import type { Builder3DProps } from './Builder3D.types';
import { Table3D } from './Table3D';
import type { TableNote } from './Table3D.types';

const NO_LAND: Brick[] = [];

/** A square tool: a picture first, its word small underneath. */
function Tool({ icon, label, on, disabled, tone, onPress, testID }: { icon: IconName; label: string; on?: boolean; disabled?: boolean; tone?: 'warn'; onPress: () => void; testID: string }) {
  const tint = on ? color.white : color.ink;
  return (
    <Chunky tone={on ? 'ink' : (tone ?? 'card')} depth="sm" round="md" onPress={onPress} disabled={disabled} accessibilityLabel={label} accessibilityState={{ selected: on, disabled }} testID={testID} style={{ flexGrow: 1, minWidth: 58 }} faceStyle={{ minHeight: 48, paddingHorizontal: 6, paddingTop: 3, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={22} tint={tint} />
      <Txt tint={tint} numberOfLines={1} style={{ fontSize: 12, lineHeight: 17 }}>
        {label}
      </Txt>
    </Chunky>
  );
}

/** Choices in one line that slides sideways on a phone, and as a block beside the table on a wide screen. */
function Strip({ wide, children, ltr, testID }: { wide: boolean; children: ReactNode; ltr?: boolean; testID?: string }) {
  if (wide) return <View testID={testID} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, ...(ltr ? { direction: 'ltr' as const } : {}) }}>{children}</View>;
  return (
    // Centred while it fits; slides when it does not.
    <ScrollView horizontal testID={testID} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, marginHorizontal: -space.md, ...(ltr ? { direction: 'ltr' as const } : {}) }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 6, paddingHorizontal: space.md }}>
      {children}
    </ScrollView>
  );
}

/**
 * The 3D building table with its controls: choose a piece, turn it, tap where it goes. It fills the
 * room it is given (use it on a `stage` Screen), so table, tools, pieces and colours are seen together.
 * The build itself is kept here. The table (Table3D) draws it and reports what the fingers do.
 */
export function Builder3D({ colors, sizes, initial, onChange, locked, finished, fixed, water, actors, walk, onWalkDone, blocked, scenery, effect, limit, kinds, size = PLATE, night, photo, ground, extras, shelf, onTop }: Builder3DProps) {
  const { t } = useT();
  const { width, height: screen } = useWindowDimensions();
  const wide = width >= 820 && width > screen;
  // The table takes all the room its tools leave. Its size is measured, because the drawing needs it in points.
  const [tall, setTall] = useState(0);
  const [bricks, setBricks] = useState<Brick[]>(initial ?? []);
  // The brick that was just put down, so the table can let it fall and settle once.
  const [drop, setDrop] = useState<string | null>(null);
  const [past, setPast] = useState<Brick[][]>([]);
  const [future, setFuture] = useState<Brick[][]>([]);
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
  // The how-to line shows when a tool is chosen, then makes room for the table.
  const [helping, setHelping] = useState(true);
  useEffect(() => {
    setHelping(true);
    const timer = setTimeout(() => setHelping(false), 7000);
    return () => clearTimeout(timer);
  }, [mode]);
  const land = fixed ?? NO_LAND;

  const commit = (next: Brick[], pick: string | null, dropped: string | null, placed = true) => {
    setPast((p) => [...p.slice(-60), bricks]);
    setFuture([]);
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
  const show = (build: Brick[]) => {
    setBricks(build);
    setPicked(null);
    setDrop(null);
    onChange?.(build);
  };
  const undo = () => {
    const before = past[past.length - 1];
    if (!before) return;
    setPast(past.slice(0, -1));
    setFuture([...future, bricks]);
    show(before);
  };
  const redo = () => {
    const after = future[future.length - 1];
    if (!after) return;
    setFuture(future.slice(0, -1));
    setPast([...past, bricks]);
    show(after);
  };

  const kind: PieceKind = piece.kind ?? 'brick';
  const offered = kind === 'brick' ? sizes : KIND_SIZES[kind];
  const pickKind = (k: PieceKind) => {
    const s = (k === 'brick' ? sizes : KIND_SIZES[k])[0];
    setPiece({ color: piece.color, w: s[1], d: s[0], ...(k === 'brick' ? {} : { kind: k }), ...(k === 'slope' ? { face: 0 as const } : {}) });
  };
  const sameSize = (s: [number, number]) => Math.min(piece.w, piece.d) === s[0] && Math.max(piece.w, piece.d) === s[1];
  const group = shelf && pickedBrick ? joined(bricks, pickedBrick.id) : [];
  const gifts = shelf?.gifts ?? 0;
  const keep = () => {
    if (!shelf || group.length === 0) return;
    if (shelf.models.length - gifts >= shelf.room) return setNote('shelfFull');
    if (group.length > MODEL_MAX) return setNote('tooBig');
    shelf.onSave(toModel(group));
    click();
    setNote('kept');
  };
  const hint = note === 'noRoom' ? t('game.b3d.noRoom') : note === 'shelfFull' ? t('game.b3d.shelfFull') : note === 'tooBig' ? t('game.b3d.tooBig') : note === 'kept' ? t('game.b3d.kept') : mode === 'shelf' && !note ? t(shelf && shelf.models.length > 0 ? 'game.b3d.shelfHint' : 'game.b3d.shelfEmpty') : note === 'smooth' ? t('game.b3d.smooth') : note === 'limit' ? t('game.b3d.limit') : note === 'busy' ? t('game.b3d.busy') : note === 'stuck' ? t('game.b3d.stuck') : extra ? extra.hint : mode === 'add' ? t('game.b3d.addHint') : pickedBrick ? t('game.b3d.moveHint2') : t('game.b3d.moveHint');

  const go = (next: string) => {
    setMode(next);
    setNote(null);
    setPicked(null);
  };
  const chip = { paddingVertical: 5, paddingHorizontal: 11, minHeight: 38, justifyContent: 'center' } as const;

  const tools = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, opacity: locked ? 0.35 : 1 }}>
      {canAdd ? <Tool icon="plus" label={t('game.b3d.add')} on={mode === 'add'} onPress={() => go('add')} testID="b3d-add" /> : null}
      <Tool icon="hand" label={t('game.b3d.move')} on={mode === 'move'} onPress={() => go('move')} testID="b3d-move" />
      {(extras ?? []).map((e) => (
        <Tool key={e.id} icon={e.icon ?? 'brush'} label={e.label} on={mode === e.id} onPress={() => go(e.id)} testID={`b3d-extra-${e.id}`} />
      ))}
      {shelf ? <Tool icon="box" label={t('game.b3d.shelf')} on={mode === 'shelf'} onPress={() => go('shelf')} testID="b3d-shelf" /> : null}
      <Tool icon="swap" label={t('game.b3d.turn')} onPress={turnPiece} testID="b3d-turn" />
      <Tool icon="undo" label={t('common.undo')} disabled={past.length === 0} onPress={undo} testID="b3d-undo" />
      <Tool icon="redo" label={t('game.b3d.redo')} disabled={future.length === 0} onPress={redo} testID="b3d-redo" />
      {pickedBrick ? <Tool icon="trash" label={t('game.b3d.remove')} tone="warn" onPress={remove} testID="b3d-remove" /> : null}
      {shelf && pickedBrick && mode === 'move' ? <Tool icon="star" label={t('game.b3d.keep')} tone="warn" onPress={keep} testID="b3d-keep" /> : null}
    </View>
  );

  const choices = (
    <>
      {mode === 'shelf' && shelf && shelf.models.length > 0 ? (
        <Strip wide={wide} ltr>
          {shelf.models.map((m, i) => (
            <Chunky key={i} depth="sm" round="md" tone={model === i ? 'warn' : 'card'} onPress={() => setModel(i)} accessibilityRole="radio" accessibilityState={{ selected: model === i }} accessibilityLabel={`${t('game.b3d.shelf')} ${i + 1}`} testID={`b3d-model-${i}`} faceStyle={{ padding: 6, width: 86, height: 78, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 76 }}>
                <BrickView items={m.map((brick, n) => ({ brick: { ...brick, id: `m${n}` }, isNew: false }))} dimOld={false} height={64} />
              </View>
            </Chunky>
          ))}
          {model >= gifts ? <IconButton icon="trash" label={t('game.b3d.removeModel')} onPress={() => { shelf.onRemove(model); setModel(0); }} testID="b3d-model-remove" /> : null}
        </Strip>
      ) : null}
      {extra?.options ? (
        <Strip wide={wide}>
          {extra.options.map((o) => (
            <Chunky key={o.id} depth="sm" round="md" tone={chosen === o.id ? 'ink' : 'card'} onPress={() => setOption({ ...option, [extra.id]: o.id })} accessibilityRole="radio" accessibilityState={{ selected: chosen === o.id }} testID={`b3d-option-${o.id}`} faceStyle={{ ...chip, minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              {o.swatch ? <View style={{ width: 22, height: 22, borderRadius: 7, backgroundColor: o.swatch, borderWidth: 2, borderColor: color.line }} /> : null}
              <Txt variant="label" tint={chosen === o.id ? color.white : color.ink}>
                {o.label}
              </Txt>
            </Chunky>
          ))}
        </Strip>
      ) : null}
      {mode === 'add' ? (
        <View style={{ gap: wide ? space.md : 6, opacity: locked ? 0.35 : 1 }}>
          {kinds && kinds.length > 1 ? (
            <Strip wide={wide}>
              {kinds.map((k) => (
                <Chunky key={k} depth="sm" round="md" tone={kind === k ? 'ink' : 'card'} onPress={() => pickKind(k)} accessibilityRole="radio" accessibilityState={{ selected: kind === k }} testID={`b3d-kind-${k}`} faceStyle={chip}>
                  <Txt variant="label" tint={kind === k ? color.white : color.ink}>
                    {t(`game.b3d.kinds.${k}`)}
                  </Txt>
                </Chunky>
              ))}
            </Strip>
          ) : null}
          <Strip wide={wide} ltr>
            {offered.map((s) => (
              <Chunky key={s.join('x')} depth="sm" round="md" tone={sameSize(s) ? 'ink' : 'card'} onPress={() => setPiece({ ...piece, w: s[1], d: s[0] })} accessibilityRole="radio" accessibilityState={{ selected: sameSize(s) }} accessibilityLabel={`${s[0]}x${s[1]}`} testID={`b3d-size-${s[0]}x${s[1]}`} style={{ width: 74 }} faceStyle={{ padding: 4, alignItems: 'center' }}>
                <View style={{ width: '100%', height: 36 }}>
                  <BrickView items={[{ brick: { id: 's', x: 0, y: 0, z: 0, w: s[1], d: s[0], color: piece.color, ...(kind === 'brick' ? {} : { kind }) }, isNew: false }]} dimOld={false} height={36} scaleBox={{ width: 130, height: 70 }} />
                </View>
                <Txt tint={sameSize(s) ? color.white : color.inkSoft} style={{ fontSize: 12, lineHeight: 16 }}>
                  {s[0]}×{s[1]}
                </Txt>
              </Chunky>
            ))}
          </Strip>
          <Strip wide={wide} ltr>
            {colors.map((c: BrickColor) => (
              <Pressable
                key={c}
                onPress={() => setPiece({ ...piece, color: c })}
                accessibilityRole="radio"
                accessibilityState={{ selected: piece.color === c }}
                accessibilityLabel={t(`board.colors.${c}`) as string}
                testID={`b3d-color-${c}`}
                style={{ width: 44, height: 44, borderRadius: 22, opacity: c.startsWith('clear') ? 0.6 : 1, backgroundColor: brickColors[c].top, borderWidth: piece.color === c ? 5 : 2, borderColor: piece.color === c ? color.ink : brickColors[c].dark }}
              />
            ))}
          </Strip>
        </View>
      ) : null}
    </>
  );

  return (
    <View style={{ flex: 1, minHeight: 0, flexDirection: wide ? 'row' : 'column', gap: wide ? space.md : 6 }}>
      <View style={{ flex: 1, minHeight: 0 }} onLayout={(e) => setTall(Math.floor(e.nativeEvent.layout.height))}>
        {tall > 0 ? (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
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
              locked={locked || finished}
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
          </View>
        ) : null}
        {!finished && !locked && (note || helping || (mode === 'shelf' && !shelf?.models.length)) ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 64, right: 12, top: size > PLATE ? 66 : 12, alignItems: 'center' }}>
            <View style={{ backgroundColor: note && note !== 'kept' ? color.warn : color.white, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, maxWidth: 420 }}>
              <Txt variant="label" center testID="b3d-hint">
                {hint}
              </Txt>
            </View>
          </View>
        ) : null}
      </View>
      {finished ? null : wide ? (
        <ScrollView style={{ width: 304, flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ gap: space.md, paddingBottom: space.sm }} showsVerticalScrollIndicator={false}>
          {tools}
          {choices}
        </ScrollView>
      ) : (
        <>
          {tools}
          {choices}
        </>
      )}
    </View>
  );
}
