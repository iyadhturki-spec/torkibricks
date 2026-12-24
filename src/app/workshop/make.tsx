import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { storage } from '@/data/storage';
import { Button, Chunky, color, Header, IconButton, Screen, space, Torki, Txt } from '@/design';
import { BASES, draftProblem, emptyDraft, FRIENDS, kept, landOfBase, MAX_LIMIT, MINE_KEY, MINE_ROOM, onBase, readMine, TOOLS, touched, waterOfBase, type Draft, type Tool } from '@/game/editor';
import { click } from '@/game/sound';
import { heightAt } from '@/game/story';
import { Builder3D } from '@/game/ui/Builder3D';
import { useT } from '@/i18n';

const LOOK = { torki: { tint: 'blue', hat: 'torki' }, duck: { tint: 'yellow', hat: 'duck' }, monkey: { tint: 'brown', hat: 'monkey' } } as const;

/** The mission editor: pick a land and a friend, place the start, home and stars, choose how many bricks the player gets. */
export default function MakeMission() {
  const { t } = useT();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const land = useMemo(() => landOfBase(draft.base), [draft.base]);
  const water = useMemo(() => waterOfBase(draft.base), [draft.base]);
  const problem = draftProblem(draft);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/workshop' as Href));

  const actors = useMemo(() => {
    const on = (s: { x: number; y: number }) => ({ ...s, layer: heightAt(land, s.x, s.y) });
    const list: NonNullable<Parameters<typeof Builder3D>[0]['actors']> = [];
    if (draft.home) list.push({ id: 'home', tint: 'white', hat: 'rabbit', ...on(draft.home) });
    if (draft.from) list.push({ id: 'friend', ...LOOK[draft.friend], small: draft.friend !== 'torki', ...on(draft.from) });
    draft.stars.forEach((s, i) => list.push({ id: `star${i}`, tint: 'yellow', kind: 'gem', ...on(s) }));
    return list;
  }, [draft, land]);

  const extras = useMemo(
    () => [
      {
        id: 'place',
        label: t('game.shop.mine.place') as string,
        hint: t('game.shop.mine.placeHint') as string,
        options: TOOLS.map((tool) => ({ id: tool, label: t(`game.shop.mine.tools.${tool}`) as string })),
        onSpot: (cell: { x: number; y: number }, option?: string) => {
          click();
          setDraft((d) => touched(d, (option ?? 'friend') as Tool, cell));
        },
      },
    ],
    [t],
  );

  const keep = async () => {
    if (problem) return;
    const list = readMine(await storage.get(MINE_KEY));
    if (list.length >= MINE_ROOM) return;
    await storage.set(MINE_KEY, JSON.stringify([...list, kept(draft)]));
    router.replace(`/mission/mine-${list.length}` as Href);
  };

  return (
    <Screen header={<Header title={t('game.shop.mine.make') as string} onBack={leave} />}>
      <Chunky tone="card" faceStyle={{ padding: space.md, gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Torki size={64} pose="tablet" />
          <Txt variant="bodyBold" style={{ flex: 1 }} tint={problem ? color.ink : color.go} testID={problem ? `make-${problem}` : 'make-ready'}>
            {problem ? t(`game.shop.mine.problems.${problem}`) : t('game.shop.mine.ready')}
          </Txt>
          <Button label={t('game.shop.mine.keep')} icon="check" tone="go" disabled={Boolean(problem)} onPress={() => void keep()} testID="make-keep" />
        </View>
        <Txt variant="label" tint={color.inkSoft}>
          {t('game.shop.mine.base')}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {BASES.map((b) => (
            <Button key={b} label={t(`game.shop.mine.bases.${b}`)} tone={draft.base === b ? 'ink' : 'card'} onPress={() => setDraft((d) => onBase(d, b))} testID={`make-base-${b}`} />
          ))}
        </View>
        <Txt variant="label" tint={color.inkSoft}>
          {t('game.shop.mine.friend')}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {FRIENDS.map((f) => (
            <Button key={f} label={t(`game.shop.mine.friends.${f}`)} tone={draft.friend === f ? 'ink' : 'card'} onPress={() => setDraft((d) => ({ ...d, friend: f }))} testID={`make-friend-${f}`} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <IconButton icon="minus" label={t('game.shop.mine.fewer')} tone={draft.limit <= 1 ? "quiet" : "card"} onPress={() => setDraft((d) => ({ ...d, limit: Math.max(1, d.limit - 1) }))} testID="make-fewer" />
          <Txt variant="bodyBold" testID="make-limit">
            {t('game.shop.mine.limit', { n: draft.limit })}
          </Txt>
          <IconButton icon="plus" label={t('game.shop.mine.more')} tone={draft.limit >= MAX_LIMIT ? "quiet" : "card"} onPress={() => setDraft((d) => ({ ...d, limit: Math.min(MAX_LIMIT, d.limit + 1) }))} testID="make-more" />
        </View>
      </Chunky>
      {/* This page scrolls, so the table gets a height of its own. */}
      <View style={{ height: 600 }}>
        <Builder3D key={draft.base} colors={['red']} sizes={[]} fixed={land} water={water} actors={actors} extras={extras} />
      </View>
    </Screen>
  );
}
