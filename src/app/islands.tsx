import { router, type Href } from 'expo-router';
import { View } from 'react-native';

import { BrickView, Chunky, Header, Screen, space, tone, Txt } from '@/design';
import { ISLANDS } from '@/game/levels';
import { doneOnIsland, useGame } from '@/game/progress';
import { useT } from '@/i18n';

/** The puzzle islands: each win adds a brick to the island's big build. */
export default function Islands() {
  const { t } = useT();
  const stars = useGame((s) => s.stars);
  return (
    <Screen header={<Header title={t('game.home.islands') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {ISLANDS.filter((i) => !i.soon).map((island) => {
          const done = doneOnIsland(stars, island.id);
          const tint = tone[island.tone];
          return (
            <Chunky key={island.id} tone={island.tone} depth="lg" round="xl" onPress={() => router.push(`/island/${island.id}` as Href)} testID={`island-${island.id}`} style={{ flexGrow: 1, flexBasis: 156, maxWidth: 420 }} faceStyle={{ padding: space.sm, gap: space.xs }}>
              <View style={{ backgroundColor: tint.tint, borderRadius: 22, padding: space.sm, direction: 'ltr' }}>
                <BrickView items={island.build.map((brick, i) => ({ brick, isNew: false, ghost: i >= done }))} dimOld={false} height={120} />
              </View>
              <Txt variant="bodyBold" tint={tint.onFace} center>
                {t(`game.islands.${island.id}`)}
              </Txt>
              <Txt variant="small" tint={tint.onFace} center>
                {t('game.piecesOf', { done, total: island.levels.length })}
              </Txt>
            </Chunky>
          );
        })}
      </View>
    </Screen>
  );
}
