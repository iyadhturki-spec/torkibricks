import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { BRICK, topOf, type Brick } from '@/domain/challenges';
import { brick as brickColors, BrickView, Button, Chunky, color, IconButton, Screen, space, Torki, Txt, type BrickColor } from '@/design';
import { useGame } from '@/game/progress';
import { cheer } from '@/game/sound';
import { Builder3D } from '@/game/ui/Builder3D';
import { Stars } from '@/game/ui/Stars';
import { getScenario, SCENARIOS, shopStars, suggested, views, type Scenario } from '@/game/workshop';
import { useT } from '@/i18n';

export default function WorkshopRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const scenario = getScenario(String(id));
  if (!scenario) {
    return (
      <Screen>
        <Button label="OK" onPress={() => router.replace('/')} />
      </Screen>
    );
  }
  return <Challenge key={scenario.id} scenario={scenario} />;
}

/** One flat picture of a build: a grid of colours. `tall` pictures are side views, where a row is one plate of height. */
function Flat({ cells, tall, label }: { cells: Map<string, BrickColor>; tall?: boolean; label: string }) {
  const STUD = 16;
  const row = tall ? STUD / BRICK : STUD;
  const spots = [...cells].map(([k, c]) => ({ a: Number(k.split(',')[0]), b: Number(k.split(',')[1]), c }));
  const wide = Math.max(...spots.map((s) => s.a)) + 1;
  const high = Math.max(...spots.map((s) => s.b)) + 1;
  const w = wide * STUD;
  const h = high * row;
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      {/* A picture of a real thing: never mirrored for Arabic. */}
      <View style={{ direction: 'ltr', height: 88, justifyContent: 'flex-end' }}>
        <Svg width={w + 4} height={h + 4} viewBox={`-2 -2 ${w + 4} ${h + 4}`}>
          {/* Empty space is shaded, so a white piece is not mistaken for nothing. */}
          <Rect x={0} y={0} width={w} height={h} fill={color.paperDeep} stroke={color.ink} strokeOpacity={0.25} strokeWidth={1.5} />
          {spots.map((s) => (
            <Rect key={`${s.a},${s.b}`} x={s.a * STUD} y={tall ? h - (s.b + 1) * row : s.b * row} width={STUD} height={row + 0.6} fill={brickColors[s.c].top} />
          ))}
          <Rect x={0} y={0} width={w} height={h} fill="none" stroke={color.ink} strokeOpacity={0.25} strokeWidth={1.5} />
        </Svg>
      </View>
      <Txt variant="small" tint={color.inkSoft} center>
        {label}
      </Txt>
    </View>
  );
}

/** A workshop table: a goal with a rule, a counter, and a kind word about what is still missing. */
function Challenge({ scenario }: { scenario: Scenario }) {
  const { t } = useT();
  const win = useGame((s) => s.win);
  const stars = useGame((s) => s.stars);
  const [built, setBuilt] = useState<Brick[]>([]);
  const [won, setWon] = useState(0);
  const [peeks, setPeeks] = useState(0);
  // Memory: the model is on show at first, and again after each "Look again".
  const [showing, setShowing] = useState(scenario.type === 'memory');
  const [effect, setEffect] = useState<NonNullable<Parameters<typeof Builder3D>[0]['effect']> | null>(null);
  const result = useMemo(() => scenario.check(built), [scenario, built]);
  const once = useRef(false);

  // Automated checks can put bricks on the table the way a child would.
  useEffect(() => {
    const g = globalThis as { __torkiBuild?: (bricks: Brick[]) => void };
    g.__torkiBuild = setBuilt;
    return () => {
      delete g.__torkiBuild;
    };
  }, []);

  useEffect(() => {
    if (!showing || !scenario.showMs) return;
    const timer = setTimeout(() => setShowing(false), scenario.showMs);
    return () => clearTimeout(timer);
  }, [showing, scenario, peeks]);

  useEffect(() => {
    if (!result.done || once.current) return;
    once.current = true;
    cheer();
    const top = built.reduce((best, b) => (topOf(b) >= topOf(best) ? b : best), built[0]);
    setEffect({ key: Date.now(), kind: 'confetti', x: top?.x ?? 6, y: top?.y ?? 6, layer: top ? topOf(top) : 0 });
    const earned = shopStars(peeks);
    win(`shop-${scenario.id}`, earned);
    setWon(earned);
  }, [result.done, built, scenario, win, peeks]);

  const goalViews = useMemo(() => (scenario.type === 'blueprint' && scenario.goal ? views(scenario.goal) : null), [scenario]);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/workshop' as Href));
  const sameType = SCENARIOS.filter((s) => s.type === scenario.type);
  const after = sameType[sameType.indexOf(scenario) + 1];
  const next = after ?? getScenario(suggested({ ...stars, [`shop-${scenario.id}`]: 3 })[0] ?? '');
  const over = scenario.limit !== undefined && built.length > scenario.limit;

  return (
    <Screen
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <IconButton icon="close" label={t('common.close')} onPress={leave} testID="shop-close" />
          <View style={{ flex: 1 }}>
            <Txt variant="heading" numberOfLines={1}>
              {t(`game.shop.items.${scenario.id}.name`)}
            </Txt>
            <Txt variant="small" tint={color.inkSoft}>
              {t(`game.shop.types.${scenario.type}.name`)} · {t(`game.shop.levels.l${scenario.level}`)}
            </Txt>
          </View>
          {result.goal > 1 ? (
            <Txt variant="heading" tint={result.done ? color.go : color.inkSoft} testID="shop-progress">
              {t('game.world.progress', { now: result.now, goal: result.goal })}
            </Txt>
          ) : null}
        </View>
      }>
      {won ? (
        <Chunky tone="go" depth="lg" round="xl" faceStyle={{ padding: space.md, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md }}>
          <Torki size={84} pose="cheer" />
          <View style={{ flex: 1, minWidth: 180, gap: 2 }}>
            <Txt variant="title" tint={color.white} testID="shop-done">
              {t('game.shop.done')}
            </Txt>
            <Txt tint={color.white}>{t('game.shop.doneBody')}</Txt>
            <Stars count={won} size={28} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {next ? <Button label={t('game.shop.nextOne')} iconEnd="next" tone="card" onPress={() => router.replace(`/workshop/${next.id}` as Href)} testID="shop-next" /> : null}
            <Button label={t('game.shop.title')} tone="card" onPress={leave} testID="shop-leave" />
          </View>
        </Chunky>
      ) : (
        <Chunky tone="card" faceStyle={{ padding: space.md, gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Torki size={64} pose="point" />
            <View style={{ flex: 1 }}>
              <Txt variant="bodyBold" testID="shop-goal">
                {t(`game.shop.items.${scenario.id}.goal`)}
              </Txt>
              {scenario.limit !== undefined ? (
                <Txt variant="label" tint={over ? color.stopDeep : color.inkSoft} testID="shop-pieces">
                  {t('game.shop.pieces', { now: built.length, limit: scenario.limit })}
                </Txt>
              ) : null}
              {result.why ? (
                <Txt variant="label" tint={color.stopDeep} testID="shop-why">
                  {t(`game.shop.why.${result.why}`)}
                </Txt>
              ) : null}
            </View>
          </View>
          {goalViews ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', gap: space.md }} testID="shop-views">
              <Flat cells={goalViews.top} label={t('game.shop.views.top') as string} />
              <Flat cells={goalViews.front} tall label={t('game.shop.views.front') as string} />
              <Flat cells={goalViews.side} tall label={t('game.shop.views.side') as string} />
            </View>
          ) : null}
          {scenario.type === 'memory' && scenario.goal ? (
            showing ? (
              <View style={{ alignItems: 'center', gap: space.sm }} testID="shop-model">
                <View style={{ width: 220, direction: 'ltr' }}>
                  <BrickView items={scenario.goal.map((brick) => ({ brick, isNew: false }))} dimOld={false} height={170} />
                </View>
                <Txt variant="label" tint={color.inkSoft}>
                  {t('game.shop.look')}
                </Txt>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md }}>
                <Txt variant="label" style={{ flex: 1, minWidth: 160 }} testID="shop-hidden">
                  {t('game.shop.hidden')} {t('game.shop.peekNote')}
                </Txt>
                <Button
                  label={t('game.shop.peek')}
                  icon="eye"
                  tone="card"
                  onPress={() => {
                    setPeeks(peeks + 1);
                    setShowing(true);
                  }}
                  testID="shop-peek"
                />
              </View>
            )
          ) : null}
        </Chunky>
      )}
      <Builder3D colors={scenario.colors} sizes={scenario.sizes} kinds={scenario.kinds} fixed={scenario.given} locked={showing} effect={effect} onChange={setBuilt} height={420} />
    </Screen>
  );
}
