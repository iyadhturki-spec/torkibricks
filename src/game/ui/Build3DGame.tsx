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
  const goalCard = (
    <Chunky tone="card" style={wide ? { width: 300 } : undefined} faceStyle={{ padding: space.md, gap: space.xs }}>
      <Txt variant="label" tint={color.inkSoft} center>
        {looking ? t('game.lookWell') : t('game.goal')}
      </Txt>
      {showGoal ? (
        <View style={{ direction: 'ltr' }}>
          <BrickView items={goal.map((brick) => ({ brick, isNew: false }))} dimOld={false} height={wide ? 260 : 150} />
        </View>
      ) : (
        <View style={{ height: wide ? 260 : 150, alignItems: 'center', justifyContent: 'center', gap: space.sm }}>
          <Brickling tint="purple" size={wide ? 72 : 48} mood="calm" />
          <Txt variant="label" center tint={color.inkSoft}>
            {t('game.hidden')}
          </Txt>
          <Button label={t('game.peek')} icon="eye" tone="card" center onPress={peek} testID="peek" />
        </View>
      )}
      {hints ? (
        <Txt variant="label" center tint={right === goal.length ? color.goDeep : color.inkSoft} testID="b3d-right">
          {t('game.b3d.right', { n: right, total: goal.length })}
        </Txt>
      ) : null}
    </Chunky>
  );

  return (
    <View style={{ flexDirection: wide ? 'row' : 'column', gap: space.md, alignItems: wide ? 'flex-start' : 'stretch' }}>
      {goalCard}
      <View style={{ flex: wide ? 1 : undefined }}>
        <Builder3D colors={pieces.colors} sizes={pieces.sizes} onChange={change} locked={looking} height={wide ? 420 : 320} />
      </View>
    </View>
  );
}
