import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import type { Brick } from '@/domain/challenges';
import { Brickling, Button, Chunky, color, IconButton, Screen, space, Torki, Txt } from '@/design';
import { storage } from '@/data/storage';
import { MINE_KEY, mineIndex, readMine, toMission } from '@/game/editor';
import { begin, chaserAt, getMission, missionAfter, missionStars, step, type Mission } from '@/game/missions';
import { useGame } from '@/game/progress';
import { hurray } from '@/game/hurray';
import { click, nope, splash, thud } from '@/game/sound';
import { heightAt } from '@/game/story';
import { Builder3D } from '@/game/ui/Builder3D';
import { clock } from '@/game/ui/format';
import { Stars } from '@/game/ui/Stars';
import { HearButton } from '@/game/ui/HearButton';
import { useT } from '@/i18n';

export default function MissionRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const slot = mineIndex(String(id));
  // A child's own mission is read from the device; the others are part of the game.
  const [mine, setMine] = useState<Mission | null | undefined>(slot < 0 ? null : undefined);
  useEffect(() => {
    if (slot < 0) return;
    void storage.get(MINE_KEY).then((text) => {
      const kept = readMine(text)[slot];
      setMine(kept ? toMission(kept.draft, String(id)) : null);
    });
  }, [slot, id]);
  const mission = slot < 0 ? getMission(String(id)) : mine;
  const [round, setRound] = useState(0);
  if (mission === undefined) return <Screen>{null}</Screen>;
  if (!mission) {
    return (
      <Screen>
        <Button label="OK" onPress={() => router.replace('/')} />
      </Screen>
    );
  }
  return <MissionScreen key={`${mission.id}-${round}`} mission={mission} onAgain={() => setRound((n) => n + 1)} />;
}

type Phase = 'plan' | 'count' | 'run' | 'bumped' | 'won';
type Effect = NonNullable<Parameters<typeof Builder3D>[0]['effect']>;

function MissionScreen({ mission, onAgain }: { mission: Mission; onAgain: () => void }) {
  const { t } = useT();
  const win = useGame((s) => s.win);
  const best = useGame((s) => s.bestMs[`mission-${mission.id}`]);
  const loose = mission.loose?.length ?? 0;
  const own = mineIndex(mission.id);
  const [built, setBuilt] = useState<Brick[]>(mission.loose ?? []);
  const [run, setRun] = useState(() => begin(mission));
  // On a phone the goal needs the whole width, so the button goes under it.
  const narrow = useWindowDimensions().width < 600;
  const [phase, setPhase] = useState<Phase>(mission.auto ? 'count' : 'plan');
  const [count, setCount] = useState(3);
  const [ms, setMs] = useState(0);
  const [effect, setEffect] = useState<Effect | null>(null);
  const [stars, setStars] = useState(0);
  const live = useRef({ built, run, ms: 0, since: 0 });
  live.current.built = built;
  live.current.run = run;

  // Automated checks can put bricks on the table the way a child would.
  useEffect(() => {
    const g = globalThis as { __torkiBuild?: (bricks: Brick[]) => void };
    g.__torkiBuild = setBuilt;
    return () => {
      delete g.__torkiBuild;
    };
  }, []);

  // Three, two, one: time to look and to put the first brick down.
  useEffect(() => {
    if (phase !== 'count') return;
    setCount(3);
    const tick = setInterval(() => {
      setCount((n) => {
        if (n <= 1) {
          clearInterval(tick);
          setPhase('run');
        }
        return n - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [phase]);

  // The beat: everything that moves takes one step. The clock only runs while things move.
  useEffect(() => {
    if (phase !== 'run') return;
    live.current.since = Date.now();
    const now = () => live.current.ms + Date.now() - live.current.since;
    const watch = setInterval(() => setMs(now()), 250);
    const beat = setInterval(() => {
      const { run: next, happened } = step(mission, live.current.run, live.current.built);
      live.current.run = next;
      setRun(next);
      const show = (type: (typeof happened)[number]['type'], kind: Effect['kind']) => {
        const h = happened.find((x) => x.type === type);
        if (h) setEffect({ key: Date.now(), kind, ...h.at });
        return Boolean(h);
      };
      if (show('win', 'confetti')) {
        hurray();
        const total = now();
        const got = missionStars(mission, { bumps: next.bumps, ms: total, used: live.current.built.length - loose });
        live.current.ms = total;
        setMs(total);
        setStars(got);
        if (own < 0) win(`mission-${mission.id}`, got, total);
        else {
          // Won by its maker: now it is proven that it can be done.
          void storage.get(MINE_KEY).then((text) => {
            const list = readMine(text);
            if (list[own] && !list[own].proven) void storage.set(MINE_KEY, JSON.stringify(list.map((m, i) => (i === own ? { ...m, proven: true } : m))));
          });
        }
        setTimeout(() => setPhase('won'), 1100);
        clearInterval(beat);
        clearInterval(watch);
      } else if (show('bump', 'dust')) {
        nope();
        live.current.ms = now();
        setPhase('bumped');
      } else if (show('gem', 'sparkle')) click();
      else if (show('stop', mission.chasers?.[0]?.kind === 'rock' ? 'dust' : 'sparkle')) thud();
      else if (happened.some((h) => h.type === 'home')) splash();
    }, mission.beat);
    return () => {
      clearInterval(beat);
      clearInterval(watch);
    };
  }, [phase, mission, win, loose, own]);

  const actors = useMemo(() => {
    const on = (s: { x: number; y: number }) => ({ ...s, layer: heightAt(mission.land, s.x, s.y) });
    const list: NonNullable<Parameters<typeof Builder3D>[0]['actors']> = [{ id: 'home', ...mission.homeLook, ...on(mission.home) }];
    run.walkers.forEach((w, i) => list.push({ id: `w${i}`, ...mission.walkers[i].look, small: mission.walkers[i].look.hat !== 'torki', moves: true, ...w.at }));
    (mission.gems ?? []).forEach((g, i) => {
      if (!run.gems[i]) list.push({ id: `gem${i}`, tint: 'yellow', kind: 'gem', ...on(g) });
    });
    run.chasers.forEach((c, i) => {
      if (!c.gone) list.push({ id: `c${i}`, tint: i % 2 ? 'purple' : 'yellow', kind: mission.chasers![i].kind, moves: true, ...chaserAt(mission, run, i) });
    });
    return list;
  }, [mission, run]);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const next = missionAfter(mission.id);
  const used = built.length - loose;
  const again = () => {
    setRun(begin(mission, run));
    setPhase(mission.auto ? 'count' : 'plan');
  };
  const rules = [t('game.mission.star.bump'), mission.gold ? t('game.mission.star.gold', { time: clock(mission.gold * 1000) }) : null, mission.par ? t('game.mission.star.par', { count: mission.par }) : null].filter(Boolean).join(' · ');

  return (
    <Screen
      stage
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <IconButton icon="close" label={t('common.close')} onPress={leave} testID="mission-close" />
          <Txt variant="heading" style={{ flex: 1 }} numberOfLines={1}>
            {own < 0 ? t(`game.mission.names.${mission.id}`) : t('game.shop.mine.name', { n: own + 1 })}
          </Txt>
          <Txt variant="heading" tint={mission.gold && ms > mission.gold * 1000 ? color.inkSoft : color.go} testID="mission-clock">
            {clock(ms)}
          </Txt>
        </View>
      }
    >
      {phase === 'won' ? (
        <Chunky tone="go" depth="lg" round="xl" faceStyle={{ padding: space.lg, alignItems: 'center', gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', direction: 'ltr' }}>
            <Torki size={110} pose="cheer" />
            <Brickling tint="yellow" size={72} />
          </View>
          <Txt variant="title" tint={color.white} center testID="mission-done">
            {t('game.mission.saved')}
          </Txt>
          <Stars count={stars} size={40} />
          <Txt variant="bodyBold" tint={color.white} center>
            {t('game.win.time', { time: clock(ms) })}
            {best ? `  ·  ${t('game.win.best', { time: clock(best) })}` : ''}
          </Txt>
          {stars < 3 ? (
            <Txt tint={color.white} center>
              {t('game.mission.star.lead')} {rules}
            </Txt>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, justifyContent: 'center' }}>
            {next ? <Button label={t('game.mission.next')} iconEnd="next" tone="card" size="lg" onPress={() => router.replace(`/mission/${next.id}` as Href)} testID="mission-next" /> : null}
            <Button label={t('game.win.again')} tone="card" onPress={onAgain} testID="mission-again" />
            <Button label={t('game.win.map')} tone="card" onPress={leave} testID="mission-leave" />
          </View>
        </Chunky>
      ) : (
        <Chunky tone={phase === 'bumped' ? 'warn' : 'card'} faceStyle={{ padding: space.sm, flexDirection: narrow ? 'column' : 'row', alignItems: narrow ? 'stretch' : 'center', gap: space.sm }}>
          <View style={{ flex: narrow ? undefined : 1, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Torki size={52} pose={phase === 'bumped' ? 'listen' : 'point'} />
          <View style={{ flex: 1 }}>
            <Txt variant="bodyBold" testID="mission-goal">
              {phase === 'bumped' ? t('game.mission.oops') : own < 0 ? t(`game.mission.goals.${mission.id}`) : t('game.shop.mine.goal')}
            </Txt>
            <Txt variant="small" tint={color.inkSoft}>
              {t('game.mission.star.lead')} {rules}
            </Txt>
            {mission.limit ? (
              <Txt variant="small" tint={used >= mission.limit ? color.stopDeep : color.inkSoft} testID="mission-bricks">
                {t('game.mission.bricks', { used, limit: mission.limit })}
              </Txt>
            ) : null}
          </View>
          {phase !== 'bumped' && phase !== 'count' && own < 0 ? <HearButton text={t(`game.mission.goals.${mission.id}`) as string} /> : null}
          </View>
          {phase === 'plan' ? <Button label={t('game.mission.go')} iconEnd="play" tone="go" size={narrow ? 'md' : 'lg'} center={narrow} onPress={() => setPhase('run')} testID="mission-go" /> : null}
          {phase === 'bumped' ? <Button label={t('game.mission.retry')} iconEnd="play" tone="ink" size={narrow ? 'md' : 'lg'} center={narrow} onPress={again} testID="mission-retry" /> : null}
          {phase === 'count' ? (
            <Txt variant="display" center={narrow} tint={color.go} testID="mission-count">
              {count > 0 ? count : ''}
            </Txt>
          ) : null}
        </Chunky>
      )}
      <Builder3D
        scenery={mission.scenery}
        colors={mission.colors}
        sizes={mission.sizes}
        initial={mission.loose}
        limit={mission.limit}
        fixed={mission.land}
        water={mission.water}
        actors={actors}
        blocked={actors}
        effect={effect}
        onChange={setBuilt}
        finished={phase === 'won'}
      />
    </Screen>
  );
}
