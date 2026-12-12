import { router, type Href } from 'expo-router';
import { View } from 'react-native';

import { Brickling, Chunky, color, Header, Icon, Screen, space, Torki, Txt } from '@/design';
import { avatarBrick } from '@/design/tokens';
import { useGame } from '@/game/progress';
import { LANDS, QUESTS, worldFriends } from '@/game/quests';
import { Stars } from '@/game/ui/Stars';
import { useT } from '@/i18n';

const LAND_TONE = { meadow: 'go', lake: 'sky', hills: 'grape', snow: 'ink', town: 'stop', island: 'warn' } as const;

/** The creative corner: four lands of the child's own, and quests that ask for a form, not for a copy. */
export default function Worlds() {
  const { t } = useT();
  const stars = useGame((s) => s.stars);
  const friends = worldFriends(stars);

  return (
    <Screen header={<Header title={t('game.world.title') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Torki size={84} pose="dance" />
        <View style={{ flex: 1 }}>
          <Txt variant="bodyBold">{t('game.world.body')}</Txt>
          <Txt variant="small" tint={color.inkSoft} testID="world-friends">
            {t('game.world.friends', { count: friends.length })}
          </Txt>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {LANDS.map((land) => (
          <Chunky key={land.id} tone={LAND_TONE[land.id]} depth="lg" round="xl" onPress={() => router.push(`/world/${land.id}` as Href)} testID={`world-${land.id}`} style={{ flexGrow: 1, flexBasis: 160 }} faceStyle={{ padding: space.lg, alignItems: 'center', gap: space.sm, minHeight: 120, justifyContent: 'center' }}>
            <Txt variant="title" tint={land.id === 'island' ? color.ink : color.white} center>
              {t(`game.world.lands.${land.id}`)}
            </Txt>
            <Icon name="next" size={28} tint={land.id === 'island' ? color.ink : color.white} />
          </Chunky>
        ))}
      </View>

      <Chunky tone="warn" depth="lg" round="xl" onPress={() => router.push('/holds' as Href)} testID="world-holds" faceStyle={{ padding: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 72 }}>
        <View style={{ flex: 1 }}>
          <Txt variant="bodyBold">{t('game.holds.title')}</Txt>
          <Txt variant="small">{t('game.holds.card')}</Txt>
        </View>
        <Icon name="next" size={28} tint={color.ink} />
      </Chunky>

      <Txt variant="display" accessibilityRole="header">
        {t('game.world.questsTitle')}
      </Txt>
      <Txt tint={color.inkSoft}>{t('game.world.questsBody')}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {QUESTS.map((quest, i) => {
          const won = stars[`quest-${quest.id}`] ?? 0;
          return (
            <Chunky key={quest.id} tone="card" depth="lg" round="xl" onPress={() => router.push(`/quest/${quest.id}` as Href)} testID={`quest-${quest.id}`} style={{ flexGrow: 1, flexBasis: 240 }} faceStyle={{ padding: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 96 }}>
              <View style={{ opacity: won ? 1 : 0.3 }}>
                <Brickling tint={quest.friend.tint in avatarBrick ? (quest.friend.tint as keyof typeof avatarBrick) : 'purple'} size={48} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt variant="bodyBold">
                  {i + 1}. {t(`game.world.quests.${quest.id}.name`)}
                </Txt>
                <Txt variant="small" tint={color.inkSoft}>
                  {t(`game.world.quests.${quest.id}.goal`)}
                </Txt>
                {won ? <Stars count={won} size={18} /> : null}
              </View>
            </Chunky>
          );
        })}
      </View>
    </Screen>
  );
}
