import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { storage } from '@/data/storage';
import { Chunky, color, Header, Icon, Screen, space, tone, Txt } from '@/design';
import { MINE, MINE_KEY, pictureFromRows, pictureOpen, PICTURES, trimRows, type Picture, type PictureTier } from '@/game/pictures';
import { useGame } from '@/game/progress';
import { PictureThumb } from '@/game/ui/RainBits';
import { Stars } from '@/game/ui/Stars';
import { useT } from '@/i18n';

const TIERS: PictureTier[] = [1, 2, 3];
const TIER_TONE = { 1: 'go', 2: 'sky', 3: 'grape' } as const;

/** Brick Rain: choose a picture to follow, make your own, or play the endless wall. */
export default function Pictures() {
  const { t } = useT();
  const stars = useGame((s) => s.stars);
  const [mine, setMine] = useState<Picture | null>(null);

  useEffect(() => {
    storage
      .get(MINE_KEY)
      .then((raw) => {
        const rows = raw ? trimRows(JSON.parse(raw) as string[]) : [];
        if (rows.length) setMine(pictureFromRows(MINE, 2, rows));
      })
      .catch(() => undefined);
  }, []);

  return (
    <Screen header={<Header title={t('game.rain.title') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <Txt center tint={color.inkSoft}>
        {t('game.pictures.intro')}
      </Txt>

      {TIERS.map((tier) => (
        <View key={tier} style={{ gap: space.md }}>
          <View>
            <Txt variant="heading">{t(`game.pictures.tier${tier}`)}</Txt>
            <Txt variant="small" tint={color.inkSoft}>
              {t(`game.pictures.tier${tier}Body`)}
            </Txt>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            {PICTURES.filter((p) => p.tier === tier).map((p) => {
              const open = pictureOpen(stars, p.id);
              const won = stars[`pic-${p.id}`] ?? 0;
              return (
                <Chunky
                  key={p.id}
                  tone={open ? TIER_TONE[tier] : 'quiet'}
                  depth="lg"
                  round="xl"
                  disabled={!open}
                  onPress={() => router.push(`/picture/${p.id}` as Href)}
                  testID={`pic-${p.id}`}
                  style={{ flexGrow: 1, flexBasis: 150, maxWidth: 240 }}
                  faceStyle={{ padding: space.md, alignItems: 'center', gap: space.sm }}>
                  <View style={{ backgroundColor: open ? tone[TIER_TONE[tier]].tint : color.paperDeep, borderRadius: 18, padding: space.sm, height: 118, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ opacity: open ? 1 : 0.35 }}>
                      <PictureThumb picture={p} cell={11} />
                    </View>
                  </View>
                  <Txt variant="bodyBold" tint={open ? color.white : color.inkSoft}>
                    {t(`game.pictures.names.${p.id}`)}
                  </Txt>
                  <Stars count={won} size={20} />
                </Chunky>
              );
            })}
          </View>
        </View>
      ))}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        <Chunky tone="warn" depth="lg" round="xl" onPress={() => router.push('/picture/make' as Href)} testID="pic-make" style={{ flexGrow: 1, flexBasis: 280 }} faceStyle={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <View style={{ width: 104, height: 96, backgroundColor: tone.warn.tint, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}>
            {mine ? <PictureThumb picture={mine} cell={10} /> : <Icon name="plus" size={38} tint={color.ink} />}
          </View>
          <View style={{ flex: 1 }}>
            <Txt variant="heading">{t('game.pictures.make')}</Txt>
            <Txt>{t('game.pictures.makeBody')}</Txt>
          </View>
        </Chunky>
        <Chunky tone="stop" depth="lg" round="xl" onPress={() => router.push('/rain' as Href)} testID="pic-endless" style={{ flexGrow: 1, flexBasis: 280 }} faceStyle={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <View style={{ width: 104, height: 96, backgroundColor: tone.stop.tint, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="play" size={38} tint={color.stopDeep} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt variant="heading" tint={color.white}>
              {t('game.pictures.endless')}
            </Txt>
            <Txt tint={color.white}>{t('game.rain.body')}</Txt>
          </View>
        </Chunky>
      </View>
    </Screen>
  );
}
