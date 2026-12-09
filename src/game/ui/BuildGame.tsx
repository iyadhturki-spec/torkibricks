import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, useWindowDimensions, View } from 'react-native';

import type { Brick } from '@/domain/challenges';
import { BrickView, Brickling, Button, Chunky, color, space, Txt } from '@/design';
import { useT } from '@/i18n';

import { placeable, specBrick, tray, tryPlace, type Spec } from '../engine';
import { sharedScale } from './VisualView';

export interface BuildGameProps {
  model: Brick[];
  /** Show where the next brick goes. */
  guided: boolean;
  /** Memory game: the model hides after a look. */
  flashMs?: number;
  seed: number;
  onDone: (mistakes: number, ms: number) => void;
}

const PEEK_MS = 2000;

/** Rebuild a model by choosing the right brick each time. The app places it, so small hands only tap. */
export function BuildGame({ model, guided, flashMs, seed, onDone }: BuildGameProps) {
  const { t } = useT();
  const { width } = useWindowDimensions();
  const wide = width >= 720;
  const [placed, setPlaced] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const [showGoal, setShowGoal] = useState(true);
  const started = useRef(Date.now());
  const pop = useRef(new Animated.Value(1)).current;

  const placedSet = useMemo(() => new Set(placed), [placed]);
  const options = useMemo(() => tray(model, placedSet, guided, seed), [model, placedSet, guided, seed]);
  const next = placeable(model, placedSet)[0];
  const looking = Boolean(flashMs) && showGoal && placed.length === 0 && mistakes === 0;

  useEffect(() => {
    if (!flashMs) return;
    const id = setTimeout(() => {
      setShowGoal(false);
      started.current = Date.now();
    }, flashMs);
    return () => clearTimeout(id);
  }, [flashMs]);

  const peek = () => {
    setShowGoal(true);
    setMistakes((m) => m + 1);
    setTimeout(() => setShowGoal(false), PEEK_MS);
  };

  const choose = (spec: Spec, i: number) => {
    if (looking) return;
    const hit = tryPlace(model, placedSet, guided, spec);
    if (!hit) {
      setMistakes((m) => m + 1);
      setWrong(i);
      setTimeout(() => setWrong(null), 450);
      return;
    }
    const now = [...placed, hit.id];
    setPlaced(now);
    Animated.sequence([
      Animated.timing(pop, { toValue: 1.07, duration: 90, useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    if (now.length === model.length) {
      const ms = Date.now() - started.current;
      setTimeout(() => onDone(mistakes, ms), 700);
    }
  };

  const built = [
    ...model.filter((b) => placedSet.has(b.id)).map((brick) => ({ brick, isNew: false })),
    ...(guided && next ? [{ brick: next, isNew: false, ghost: true }] : []),
  ];
  const scaleBox = useMemo(() => sharedScale(options.map((o) => [specBrick(o)])), [options]);
  const panelHeight = wide ? 260 : 170;

  return (
    <View style={{ gap: space.md, flexGrow: 1 }}>
      <View style={{ flexDirection: 'row', gap: space.md, direction: 'ltr' }}>
        <Chunky tone="card" style={{ flex: 1 }} faceStyle={{ padding: space.md, gap: space.xs }}>
          <Txt variant="label" tint={color.inkSoft} center>
            {t('game.goal')}
          </Txt>
          {showGoal ? (
            <BrickView items={model.map((brick) => ({ brick, isNew: false }))} dimOld={false} height={panelHeight} />
          ) : (
            <View style={{ height: panelHeight, alignItems: 'center', justifyContent: 'center', gap: space.sm }}>
              <Brickling tint="purple" size={72} mood="calm" />
              <Txt variant="label" center tint={color.inkSoft}>
                {t('game.hidden')}
              </Txt>
              <Button label={t('game.peek')} icon="eye" tone="card" center onPress={peek} testID="peek" />
            </View>
          )}
        </Chunky>
        <Chunky tone="card" style={{ flex: 1 }} faceStyle={{ padding: space.md, gap: space.xs }}>
          <Txt variant="label" tint={color.inkSoft} center>
            {t('game.yours')}
          </Txt>
          <Animated.View style={{ transform: [{ scale: pop }] }}>
            <BrickView items={built} dimOld={false} height={panelHeight} frame={model} />
          </Animated.View>
        </Chunky>
      </View>

      <Txt variant="heading" center>
        {looking ? t('game.lookWell') : t('game.pickBrick')}
      </Txt>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.md, direction: 'ltr', opacity: looking ? 0.3 : 1 }}>
        {options.map((spec, i) => (
          <Chunky
            key={`${placed.length}-${i}`}
            tone={wrong === i ? 'stop' : 'card'}
            depth="lg"
            onPress={() => choose(spec, i)}
            accessibilityLabel={`${spec.color} ${spec.a}x${spec.b}`}
            testID={tryPlace(model, placedSet, guided, spec) ? 'brick-right' : 'brick-wrong'}
            style={{ width: wide ? 150 : 132 }}
            faceStyle={{ padding: space.sm, alignItems: 'center' }}>
            <View style={{ height: 84, width: '100%' }}>
              <BrickView items={[{ brick: specBrick(spec), isNew: false }]} dimOld={false} height={84} scaleBox={scaleBox} />
            </View>
            <Txt variant="label" tint={wrong === i ? color.white : color.inkSoft} style={{ writingDirection: 'ltr' }}>
              {spec.a}×{spec.b}
            </Txt>
          </Chunky>
        ))}
      </View>
    </View>
  );
}
