import { router, type Href } from 'expo-router';
import { View } from 'react-native';

import { BrickView, Chunky, color, Header, Screen, space, Torki, Txt } from '@/design';
import { CHALLENGES } from '@/domain/challenges';
import { useGame } from '@/game/progress';
import { Stars } from '@/game/ui/Stars';
import { useT } from '@/i18n';

/** Real bricks: the screen is only the instruction sheet. The building happens on the table. */
export default function RealMenu() {
  const { t } = useT();
  const stars = useGame((s) => s.stars);

  return (
    <Screen header={<Header title={t('game.real.title') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Torki pose="point" size={96} />
        <Txt variant="heading" style={{ flex: 1 }}>
          {t('game.real.intro')}
        </Txt>
      </View>
      {([1, 2, 3] as const).map((level) => (
        <View key={level} style={{ gap: space.md }}>
          <Txt variant="title">{t(`game.real.levels.${level}`)}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            {CHALLENGES.filter((c) => c.level === level).map((c) => {
              const won = stars[`real-${c.id}`] ?? 0;
              return (
                <Chunky
                  key={c.id}
                  tone={won ? 'go' : 'card'}
                  depth="lg"
                  round="xl"
                  onPress={() => router.push(`/real/${c.id}` as Href)}
                  testID={`real-${c.id}`}
                  style={{ width: 168 }}
                  faceStyle={{ padding: space.sm, alignItems: 'center', gap: 2 }}>
                  <View style={{ width: '100%', backgroundColor: color.card, borderRadius: 18, direction: 'ltr' }}>
                    <BrickView items={c.bricks.map((brick) => ({ brick, isNew: false }))} dimOld={false} height={110} />
                  </View>
                  <Txt variant="bodyBold" tint={won ? color.white : color.ink} center>
                    {t(`challenges.${c.id}`)}
                  </Txt>
                  <Txt variant="small" tint={won ? color.white : color.inkSoft} center>
                    {t('game.real.bricks', { count: c.bricks.length })}
                  </Txt>
                  {won ? <Stars count={won} size={18} /> : <View style={{ height: 18 }} />}
                </Chunky>
              );
            })}
          </View>
        </View>
      ))}
    </Screen>
  );
}
