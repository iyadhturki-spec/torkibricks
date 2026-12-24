import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { topOf, type Brick } from '@/domain/challenges';
import { Button, Chunky, color, IconButton, Screen, space, Torki, Txt } from '@/design';
import { useGame } from '@/game/progress';
import { KINDS } from '@/game/catalogue';
import { ALL_COLORS, ALL_SIZES, getQuest, QUESTS, type Quest } from '@/game/quests';
import { hurray } from '@/game/hurray';
import { heightAt } from '@/game/story';
import { Builder3D } from '@/game/ui/Builder3D';
import { Stars } from '@/game/ui/Stars';
import { HearButton } from '@/game/ui/HearButton';
import { useT } from '@/i18n';

export default function QuestRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const quest = getQuest(String(id));
  if (!quest) {
    return (
      <Screen>
        <Button label="OK" onPress={() => router.replace('/')} />
      </Screen>
    );
  }
  return <QuestScreen key={quest.id} quest={quest} />;
}

/** A quest table: the goal is a form, the child decides how to build it, and the counter shows how far it has come. */
function QuestScreen({ quest }: { quest: Quest }) {
  const { t } = useT();
  const win = useGame((s) => s.win);
  const [built, setBuilt] = useState<Brick[]>([]);
  const [won, setWon] = useState(false);
  const [effect, setEffect] = useState<NonNullable<Parameters<typeof Builder3D>[0]['effect']> | null>(null);
  const progress = useMemo(() => quest.measure(built), [quest, built]);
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
    if (!progress.done || once.current) return;
    once.current = true;
    hurray();
    const top = built.reduce((best, b) => (b.z >= best.z ? b : best), built[0]);
    setEffect({ key: Date.now(), kind: 'confetti', x: top?.x ?? 6, y: top?.y ?? 6, layer: top ? topOf(top) : 0 });
    win(`quest-${quest.id}`, 3);
    setWon(true);
  }, [progress.done, built, quest, win]);

  const on = (s: { x: number; y: number }) => ({ ...s, layer: heightAt(quest.land, s.x, s.y) });
  const actors = useMemo(() => {
    const list: NonNullable<Parameters<typeof Builder3D>[0]['actors']> = [];
    if (quest.guest) list.push({ id: 'guest', ...quest.guest.look, ...on(quest.guest.at) });
    if (quest.flag) list.push({ id: 'flag', tint: 'yellow', kind: 'gem', ...on(quest.flag) });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quest]);
  // No bricks on the guest or the star, and none standing in deep water.
  const blocked = useMemo(() => [...actors, ...(quest.deep ?? []).map((s) => ({ ...s, layer: 0 }))], [actors, quest]);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/world' as Href));
  const next = QUESTS[QUESTS.findIndex((q) => q.id === quest.id) + 1];

  return (
    <Screen
      stage
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <IconButton icon="close" label={t('common.close')} onPress={leave} testID="quest-close" />
          <Txt variant="heading" style={{ flex: 1 }} numberOfLines={1}>
            {t(`game.world.quests.${quest.id}.name`)}
          </Txt>
          {progress.goal > 1 ? (
            <Txt variant="heading" tint={progress.done ? color.go : color.inkSoft} testID="quest-progress">
              {t('game.world.progress', { now: progress.now, goal: progress.goal })}
            </Txt>
          ) : null}
        </View>
      }
    >
      {won ? (
        <Chunky tone="go" depth="lg" round="xl" faceStyle={{ padding: space.md, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md }}>
          <Torki size={84} pose="cheer" />
          <View style={{ flex: 1, minWidth: 180, gap: 2 }}>
            <Txt variant="title" tint={color.white} testID="quest-done">
              {t('game.world.done')}
            </Txt>
            <Txt tint={color.white}>{t('game.world.newFriend')}</Txt>
            <Stars count={3} size={28} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {next ? <Button label={t('game.world.nextQuest')} iconEnd="next" tone="card" onPress={() => router.replace(`/quest/${next.id}` as Href)} testID="quest-next" /> : null}
            <Button label={t('game.world.title')} tone="card" onPress={leave} testID="quest-leave" />
          </View>
        </Chunky>
      ) : (
        <Chunky tone="card" faceStyle={{ padding: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Torki size={52} pose="point" />
          <View style={{ flex: 1 }}>
            <Txt variant="bodyBold" testID="quest-goal">
              {t(`game.world.quests.${quest.id}.goal`)}
            </Txt>
            <Txt variant="small" tint={color.inkSoft}>
              {t('game.world.yourWay')}
            </Txt>
          </View>
          <HearButton text={t(`game.world.quests.${quest.id}.goal`) as string} />
        </Chunky>
      )}
      <Builder3D scenery={quest.scenery} colors={ALL_COLORS} sizes={ALL_SIZES} kinds={KINDS} fixed={quest.land} water={quest.water} actors={actors} blocked={blocked} effect={effect} onChange={setBuilt} />
    </Screen>
  );
}
