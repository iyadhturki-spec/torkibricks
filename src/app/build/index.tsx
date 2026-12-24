import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { View } from 'react-native';

import { BrickView, Chunky, color, Header, Screen, space, Torki, Txt } from '@/design';
import { BIG_BUILDS, type Guided, piecesIn, SMALL_BUILDS, starOf } from '@/game/bigbuilds';
import { BUILD_ART } from '@/game/buildArt';
import { useGame } from '@/game/progress';
import { Stars } from '@/game/ui/Stars';
import { useT } from '@/i18n';

/** Build with Torki: pick a model. Nothing is locked. */
export default function Builds() {
  const { t } = useT();
  const stars = useGame((s) => s.stars);
  const name = (g: Guided) => (g.big ? t(`game.guide.names.${g.id}`) : t(`challenges.${g.id.slice(2)}`));

  const card = (g: Guided) => (
    <Chunky key={g.id} tone="card" depth="lg" round="xl" onPress={() => router.push(`/build/${g.id}` as Href)} accessibilityLabel={name(g) as string} testID={`build-${g.id}`} style={{ flexGrow: 1, flexBasis: g.big ? 156 : 140, maxWidth: 300 }} faceStyle={{ padding: space.sm, alignItems: 'center' }}>
      <View style={{ direction: 'ltr', width: '100%' }}>
        {g.big ? (
          <Image source={BUILD_ART[g.id]} style={{ width: '100%', height: 136 }} contentFit="contain" accessible={false} />
        ) : (
          <BrickView items={piecesIn(g).map((brick) => ({ brick, isNew: false }))} dimOld={false} height={96} />
        )}
      </View>
      <Txt variant="bodyBold" center numberOfLines={1}>
        {name(g)}
      </Txt>
      {stars[starOf(g)] ? (
        <Stars count={3} size={18} />
      ) : (
        <Txt variant="small" tint={color.inkSoft}>
          {t('game.guide.pieces', { count: piecesIn(g).length })}
        </Txt>
      )}
    </Chunky>
  );

  return (
    <Screen header={<Header title={t('game.guide.title') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Torki size={76} pose="point" />
        <Txt variant="bodyBold" style={{ flex: 1 }}>
          {t('game.guide.body')}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>{BIG_BUILDS.map(card)}</View>
      <Txt variant="title" accessibilityRole="header">
        {t('game.guide.small')}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>{SMALL_BUILDS.map(card)}</View>
    </Screen>
  );
}
