import { useEffect, useMemo, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import type { Brick } from '@/domain/challenges';
import { BrickView, Brickling, Button, Chunky, color, space, Txt } from '@/design';
import { useT } from '@/i18n';

import { matchedCount, matchesGoal, piecesOf } from '../build3d';
import { Builder3D } from './Builder3D';

export interface Build3DGameProps {
  goal: Brick[];
  /** Memory game: the picture hides after a look. */
  flashMs?: number;
  /** Show how many bricks are already right. */
  hints: boolean;
  onDone: (mistakes: number, ms: number) => void;
}

const PEEK_MS = 2500;

/** Rebuild a pictured model on the 3D table, placing every brick yourself. */
export function Build3DGame({ goal, flashMs, hints, onDone }: Build3DGameProps) {
  const { t } = useT();
  const { width } = useWindowDimensions();
  const wide = width >= 820;
  const [built, setBuilt] = useState<Brick[]>([]);
  const [showGoal, setShowGoal] = useState(true);
  const [peeks, setPeeks] = useState(0);
  const [looking, setLooking] = useState(Boolean(flashMs));
  const started = useRef(Date.now());
  const finished = useRef(false);
  const pieces = useMemo(() => piecesOf(goal), [goal]);

  useEffect(() => {
    if (!flashMs) return;
    const id = setTimeout(() => {
      setShowGoal(false);
      setLooking(false);
      started.current = Date.now();
    }, flashMs);
    return () => clearTimeout(id);
  }, [flashMs]);

  const change = (bricks: Brick[]) => {
    setBuilt(bricks);
    if (!finished.current && matchesGoal(bricks, goal)) {
      finished.current = true;
      const ms = Date.now() - started.current;
      setTimeout(() => onDone(peeks, ms), 900);
    }
  };
  const peek = () => {
    setShowGoal(true);
    setPeeks((p) => p + 1);
    setTimeout(() => setShowGoal(false), PEEK_MS);
  };

  // Automated checks can finish a level through the same path a child's last brick takes.
  useEffect(() => {
    (globalThis as { __torkiSolve?: () => void }).__torkiSolve = () => change(goal);
    return () => {
      delete (globalThis as { __torkiSolve?: () => void }).__torkiSolve;
    };
  });

  const right = matchedCount(built, goal);
  const { height: screen } = useWindowDimensions();
  const pic = wide ? 260 : 104;
  const picture = showGoal ? (
    <View style={{ direction: 'ltr', width: wide ? undefined : 150 }}>
      <BrickView items={goal.map((brick) => ({ brick, isNew: false }))} dimOld={false} height={pic} />
    </View>
  ) : wide ? (
    <View style={{ height: pic, alignItems: 'center', justifyContent: 'center', gap: space.sm }}>
      <Brickling tint="purple" size={72} mood="calm" />
      <Txt variant="label" center tint={color.inkSoft}>
        {t('game.hidden')}
      </Txt>
      <Button label={t('game.peek')} icon="eye" tone="card" center onPress={peek} testID="peek" />
    </View>
  ) : (
    <View style={{ width: 150, height: pic, alignItems: 'center', justifyContent: 'center' }}>
      <Button label={t('game.peek')} icon="eye" tone="card" center onPress={peek} testID="peek" />
    </View>
  );
  const title = (
    <Txt variant="label" tint={color.inkSoft} center>
      {looking ? t('game.lookWell') : showGoal ? t('game.goal') : t('game.hidden')}
    </Txt>
  );
  const count = hints ? (
    <Txt variant="label" center tint={right === goal.length ? color.goDeep : color.inkSoft} testID="b3d-right">
      {t('game.b3d.right', { n: right, total: goal.length })}
    </Txt>
  ) : null;
  // On a phone the picture sits beside its words in one short row, so the table and the bricks fit on the screen.
  const goalCard = wide ? (
    <Chunky tone="card" style={{ width: 300 }} faceStyle={{ padding: space.md, gap: space.xs }}>
      {showGoal ? title : null}
      {picture}
      {count}
    </Chunky>
  ) : (
    <Chunky tone="card" faceStyle={{ padding: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      {picture}
      <View style={{ flex: 1, gap: space.xs }}>
        {title}
        {count}
      </View>
    </Chunky>
  );

  return (
    <View style={{ flexDirection: wide ? 'row' : 'column', gap: space.md, alignItems: wide ? 'flex-start' : 'stretch' }}>
      {goalCard}
      <View style={{ flex: wide ? 1 : undefined }}>
        <Builder3D colors={pieces.colors} sizes={pieces.sizes} onChange={change} locked={looking} height={wide ? 420 : Math.max(240, Math.min(320, screen - 560))} />
      </View>
    </View>
  );
}
