import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Svg, { G, Polygon, Rect } from 'react-native-svg';

import { BRICK, topOf, type Brick } from '@/domain/challenges';
import { brick as brickColors, BrickView, Button, Chunky, color, IconButton, Screen, space, Torki, Txt, type BrickColor } from '@/design';
import { useGame } from '@/game/progress';
import { hurray } from '@/game/hurray';
import { Builder3D } from '@/game/ui/Builder3D';
import { Stars } from '@/game/ui/Stars';
import { getScenario, lean, SCENARIOS, shopStars, stepProblem, suggested, views, type Scenario, type StepProblem } from '@/game/workshop';
import { HearButton } from '@/game/ui/HearButton';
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
  return scenario.type === 'steps' ? <Steps key={scenario.id} scenario={scenario} /> : <Challenge key={scenario.id} scenario={scenario} />;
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

/** A little see-saw that leans the way the real one would. Left and right are real sides: never mirrored. */
function Lean({ turn, label }: { turn: number; label?: string }) {
  const angle = turn === 0 ? 0 : turn < 0 ? -9 : 9;
  return (
    <View style={{ alignItems: 'center', direction: 'ltr' }} testID={turn === 0 ? 'shop-level' : turn < 0 ? 'shop-leans-left' : 'shop-leans-right'}>
      <Svg width={150} height={54} viewBox="0 0 150 54">
        <Polygon points="75,22 61,50 89,50" fill={color.inkSoft} />
        <G rotation={angle} origin="75, 20">
          <Rect x={8} y={15} width={134} height={9} rx={4} fill={turn === 0 ? color.go : color.stop} />
        </G>
        <Rect x={30} y={50} width={90} height={3} rx={1.5} fill={color.ink} opacity={0.25} />
      </Svg>
      {label ? (
        <Txt variant="label" tint={color.go}>
          {label}
        </Txt>
      ) : null}
    </View>
  );
}

/** The win card and what comes after, shared by every kind of workshop challenge. */
function useAfter(scenario: Scenario) {
  const stars = useGame((s) => s.stars);
  const sameType = SCENARIOS.filter((s) => s.type === scenario.type);
  const after = sameType[sameType.indexOf(scenario) + 1];
  return after ?? getScenario(suggested({ ...stars, [`shop-${scenario.id}`]: 3 })[0] ?? '');
}

/**
 * Write the steps: the child does not build. He tells Torki the order, one piece at a time, and
 * Torki's build grows. A piece with nothing under it, or with something already above its place, cannot go on.
 */
function Steps({ scenario }: { scenario: Scenario }) {
  const { t } = useT();
  const win = useGame((s) => s.win);
  const goal = scenario.goal ?? [];
  const [placed, setPlaced] = useState<string[]>([]);
  const [slips, setSlips] = useState(0);
  const [problem, setProblem] = useState<StepProblem | null>(null);
  const [won, setWon] = useState(0);
  const next = useAfter(scenario);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/workshop' as Href));
  // The cards lie top piece first, so reading them in order is never the answer.
  const cards = useMemo(() => goal.map((b, i) => ({ b, i })).sort((a, c) => c.b.z - a.b.z || c.i - a.i), [goal]);
  // Stuck: every piece left has something above its place. Only starting again helps.
  const stuck = placed.length < goal.length && goal.every((b) => placed.includes(b.id) || stepProblem(goal, placed, b.id) === 'covered');

  const pick = (id: string) => {
    const why = stepProblem(goal, placed, id);
    setProblem(why);
    if (why) {
      setSlips(slips + 1);
      return;
    }
    const now = [...placed, id];
    setPlaced(now);
    if (now.length === goal.length) {
      hurray();
      const earned = shopStars(slips);
      win(`shop-${scenario.id}`, earned);
      setWon(earned);
    }
  };
  const again = () => {
    setPlaced([]);
    setProblem(null);
    setSlips(slips + 1);
  };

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
          <Txt variant="heading" tint={won ? color.go : color.inkSoft} testID="shop-progress">
            {t('game.world.progress', { now: placed.length, goal: goal.length })}
          </Txt>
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
            <Torki size={64} pose="listen" />
            <View style={{ flex: 1 }}>
              <Txt variant="bodyBold" testID="shop-goal">
                {t(`game.shop.items.${scenario.id}.goal`)}
              </Txt>
              <Txt variant="label" tint={problem ? color.stopDeep : color.inkSoft} testID={problem ? 'shop-why' : 'shop-pick'}>
                {problem ? t(`game.shop.why.${problem}`) : t('game.shop.pick')}
              </Txt>
            </View>
            <HearButton text={t(`game.shop.items.${scenario.id}.goal`) as string} />
            {placed.length > 0 ? <Button label={t('game.shop.again')} tone={stuck ? 'ink' : 'card'} onPress={again} testID="shop-again" /> : null}
          </View>
        </Chunky>
      )}
      <Chunky tone="card" faceStyle={{ padding: space.md, gap: space.sm, alignItems: 'center' }}>
        <Txt variant="label" tint={color.inkSoft}>
          {t('game.shop.built')}
        </Txt>
        {/* A picture of a real thing: never mirrored for Arabic. */}
        <View style={{ width: 260, maxWidth: '100%', direction: 'ltr' }} testID="shop-built">
          <BrickView items={goal.map((brick) => ({ brick, isNew: false, ghost: !placed.includes(brick.id) }))} dimOld={false} height={200} />
        </View>
      </Chunky>
      {won ? null : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, justifyContent: 'center' }}>
          {cards
            .filter((c) => !placed.includes(c.b.id))
            .map((c) => (
              <Chunky key={c.b.id} tone="card" depth="lg" round="xl" onPress={() => pick(c.b.id)} testID={`shop-step-${c.i}`} accessibilityLabel={`${c.i + 1}`} faceStyle={{ padding: space.sm, width: 132 }}>
                <View style={{ direction: 'ltr' }}>
                  <BrickView items={goal.map((brick) => ({ brick, isNew: brick.id === c.b.id }))} dimOld height={104} />
                </View>
              </Chunky>
            ))}
        </View>
      )}
    </Screen>
  );
}

/** A workshop table: a goal with a rule, a counter, and a kind word about what is still missing. */
function Challenge({ scenario }: { scenario: Scenario }) {
  const { t } = useT();
  const win = useGame((s) => s.win);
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
    hurray();
    const top = built.reduce((best, b) => (topOf(b) >= topOf(best) ? b : best), built[0]);
    setEffect({ key: Date.now(), kind: 'confetti', x: top?.x ?? 6, y: top?.y ?? 6, layer: top ? topOf(top) : 0 });
    const earned = shopStars(peeks);
    win(`shop-${scenario.id}`, earned);
    setWon(earned);
  }, [result.done, built, scenario, win, peeks]);

  const goalViews = useMemo(() => (scenario.type === 'blueprint' && scenario.goal ? views(scenario.goal) : null), [scenario]);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/workshop' as Href));
  const next = useAfter(scenario);
  const turn = useMemo(() => (scenario.seesaw ? lean(scenario.seesaw, [...(scenario.given ?? []), ...built]) : 0), [scenario, built]);
  const over = scenario.limit !== undefined && built.length > scenario.limit;

  return (
    <Screen
      stage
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
        <Chunky tone="card" faceStyle={{ padding: space.sm, gap: space.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Torki size={48} pose="point" />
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
            <HearButton text={t(`game.shop.items.${scenario.id}.goal`) as string} />
          </View>
          {scenario.seesaw ? <Lean turn={turn} label={turn === 0 && built.length > 0 ? (t('game.shop.level') as string) : undefined} /> : null}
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
                  <BrickView items={scenario.goal.map((brick) => ({ brick, isNew: false }))} dimOld={false} height={120} />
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
      <Builder3D colors={scenario.colors} sizes={scenario.sizes} kinds={scenario.kinds} fixed={scenario.given} onTop={!!scenario.seesaw} locked={showing} effect={effect} onChange={setBuilt} />
    </Screen>
  );
}
