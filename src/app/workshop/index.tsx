import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { storage } from '@/data/storage';

import { Chunky, color, Header, IconButton, Screen, space, Torki, Txt } from '@/design';
import { tone } from '@/design/tokens';
import { useGame } from '@/game/progress';
import { Stars } from '@/game/ui/Stars';
import { MINE_KEY, MINE_ROOM, readMine, type Mine } from '@/game/editor';
import { RELAYS } from '@/game/missions';
import { SCENARIOS, SHOP_TYPES, suggested } from '@/game/workshop';
import { useT } from '@/i18n';

const TYPE_TONE = { blueprint: 'sky', budget: 'go', strong: 'stop', pattern: 'grape', memory: 'warn', machine: 'go', steps: 'sky', event: 'grape' } as const;

/** Torki's workshop: harder challenges for skilled builders. Every one is open from the start; a tag shows a good one to try next. */
export default function Workshop() {
  const { t } = useT();
  const stars = useGame((s) => s.stars);
  const next = suggested(stars);
  const [mine, setMine] = useState<Mine[]>([]);
  // Read again whenever the child comes back: a mission may have been made, or proven by winning it.
  useFocusEffect(
    useCallback(() => {
      void storage.get(MINE_KEY).then((text) => setMine(readMine(text)));
    }, []),
  );
  const remove = (i: number) => {
    const left = mine.filter((_, k) => k !== i);
    setMine(left);
    void storage.set(MINE_KEY, JSON.stringify(left));
  };

  return (
    <Screen header={<Header title={t('game.shop.title') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Torki size={84} pose="thumb" />
        <Txt variant="bodyBold" style={{ flex: 1 }}>
          {t('game.shop.body')}
        </Txt>
      </View>
      {SHOP_TYPES.map((type) => (
        <View key={type} style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ width: 14, height: 28, borderRadius: 7, backgroundColor: tone[TYPE_TONE[type]].face }} />
            <View style={{ flex: 1 }}>
              <Txt variant="title" accessibilityRole="header">
                {t(`game.shop.types.${type}.name`)}
              </Txt>
              <Txt variant="small" tint={color.inkSoft}>
                {t(`game.shop.types.${type}.about`)}
              </Txt>
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            {SCENARIOS.filter((s) => s.type === type).map((s) => {
              const won = stars[`shop-${s.id}`] ?? 0;
              const tryIt = next.includes(s.id);
              return (
                <Chunky
                  key={s.id}
                  tone={tryIt ? TYPE_TONE[type] : 'card'}
                  depth="lg"
                  round="xl"
                  onPress={() => router.push(`/workshop/${s.id}` as Href)}
                  testID={`shop-${s.id}`}
                  style={{ flexGrow: 1, flexBasis: 200 }}
                  faceStyle={{ padding: space.md, gap: 2, minHeight: 104, justifyContent: 'center' }}>
                  <Txt variant="label" tint={tryIt ? (type === 'memory' ? color.ink : color.white) : color.inkSoft}>
                    {t(`game.shop.levels.l${s.level}`)}
                    {tryIt ? ` · ${t('game.shop.tryNext')}` : ''}
                  </Txt>
                  <Txt variant="bodyBold" tint={tryIt && type !== 'memory' ? color.white : color.ink}>
                    {t(`game.shop.items.${s.id}.name`)}
                  </Txt>
                  {won ? <Stars count={won} size={18} /> : null}
                </Chunky>
              );
            })}
          </View>
        </View>
      ))}
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <View style={{ width: 14, height: 28, borderRadius: 7, backgroundColor: tone.stop.face }} />
          <View style={{ flex: 1 }}>
            <Txt variant="title" accessibilityRole="header">
              {t('game.shop.types.relay.name')}
            </Txt>
            <Txt variant="small" tint={color.inkSoft}>
              {t('game.shop.types.relay.about')}
            </Txt>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {RELAYS.map((m, i) => {
            const won = stars[`mission-${m.id}`] ?? 0;
            const tryIt = !won && RELAYS.slice(0, i).every((r) => stars[`mission-${r.id}`]);
            return (
              <Chunky
                key={m.id}
                tone={tryIt ? 'stop' : 'card'}
                depth="lg"
                round="xl"
                onPress={() => router.push(`/mission/${m.id}` as Href)}
                testID={`shop-${m.id}`}
                style={{ flexGrow: 1, flexBasis: 200 }}
                faceStyle={{ padding: space.md, gap: 2, minHeight: 104, justifyContent: 'center' }}>
                <Txt variant="label" tint={tryIt ? color.white : color.inkSoft}>
                  {t(`game.shop.levels.l${i + 1}`)}
                  {tryIt ? ` · ${t('game.shop.tryNext')}` : ''}
                </Txt>
                <Txt variant="bodyBold" tint={tryIt ? color.white : color.ink}>
                  {t(`game.mission.names.${m.id}`)}
                </Txt>
                {won ? <Stars count={won} size={18} /> : null}
              </Chunky>
            );
          })}
        </View>
      </View>
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <View style={{ width: 14, height: 28, borderRadius: 7, backgroundColor: tone.ink.face }} />
          <View style={{ flex: 1 }}>
            <Txt variant="title" accessibilityRole="header">
              {t('game.shop.mine.title')}
            </Txt>
            <Txt variant="small" tint={color.inkSoft}>
              {t('game.shop.mine.about')}
            </Txt>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {mine.map((m, i) => (
            <Chunky
              key={i}
              tone="card"
              depth="lg"
              round="xl"
              onPress={() => router.push(`/mission/mine-${i}` as Href)}
              testID={`shop-mine-${i}`}
              style={{ flexGrow: 1, flexBasis: 200 }}
              faceStyle={{ padding: space.md, gap: 2, minHeight: 104, flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="bodyBold">{t('game.shop.mine.name', { n: i + 1 })}</Txt>
                <Txt variant="label" tint={m.proven ? color.go : color.inkSoft} testID={m.proven ? `shop-mine-${i}-proven` : `shop-mine-${i}-unproven`}>
                  {t(m.proven ? 'game.shop.mine.proven' : 'game.shop.mine.unproven')}
                </Txt>
              </View>
              <IconButton icon="trash" label={t('game.shop.mine.remove', { n: i + 1 })} onPress={() => remove(i)} testID={`shop-mine-${i}-remove`} />
            </Chunky>
          ))}
          {mine.length < MINE_ROOM ? (
            <Chunky tone="ink" depth="lg" round="xl" onPress={() => router.push('/workshop/make' as Href)} testID="shop-make" style={{ flexGrow: 1, flexBasis: 200 }} faceStyle={{ padding: space.md, minHeight: 104, justifyContent: 'center' }}>
              <Txt variant="bodyBold" tint={color.white}>
                + {t('game.shop.mine.make')}
              </Txt>
            </Chunky>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}
