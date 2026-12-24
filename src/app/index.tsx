import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { type ReactNode, useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { BrickView, Button, Chunky, color, Icon, IconButton, Screen, space, tone, type ToneName, Torki, Txt } from '@/design';
import { BUILD_ART } from '@/game/buildArt';
import { getIsland, modelBricks, WEEKLY } from '@/game/levels';
import { doorCounts, type NextUp, nextUp } from '@/game/next';
import { PICTURES } from '@/game/pictures';
import { stickers, useGame } from '@/game/progress';
import { speak } from '@/game/speak';
import { clock } from '@/game/ui/format';
import { PictureThumb } from '@/game/ui/RainBits';
import { useT } from '@/i18n';
import { useApp } from '@/state';

const Art = ({ id, height }: { id: string; height: number }) => <Image source={BUILD_ART[id]} style={{ width: '100%', height }} contentFit="contain" accessible={false} />;

/** The first screen: one big thing to play now, and a door to everything else. */
export default function Home() {
  const { t, language } = useT();
  const setLanguage = useApp((s) => s.setLanguage);
  const stars = useGame((s) => s.stars);
  const ready = useGame((s) => s.ready);
  const weeklyBest = useGame((s) => s.bestMs[WEEKLY.id]);
  const streak = useGame((s) => s.streak);
  const music = useGame((s) => s.music);
  const setMusicOn = useGame((s) => s.setMusicOn);
  const width = useWindowDimensions().width;
  const roomy = width >= 600;
  const book = stickers(stars);
  const counts = useMemo(() => doorCounts(stars), [stars]);
  const next = useMemo(() => nextUp(stars), [stars]);
  // A child who has not won anything yet gets a hello from Torki and one big button to begin.
  const isNew = ready && Object.keys(stars).length === 0;
  const progress = (c: { won: number; total: number }) => t('game.home.won', { won: c.won, total: c.total }) as string;

  const door = (toneName: ToneName, href: string, testID: string, title: string, sub: string | null, picture: ReactNode) => (
    <Chunky key={href} tone={toneName} depth="lg" round="xl" onPress={() => router.push(href as Href)} accessibilityLabel={title} testID={testID} style={{ flexGrow: 1, flexBasis: roomy ? 220 : 150 }} faceStyle={{ padding: space.sm, gap: space.xs, alignItems: 'center' }}>
      <View style={{ alignSelf: 'stretch', height: 118, backgroundColor: tone[toneName].tint, borderRadius: 22, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', direction: 'ltr' }}>{picture}</View>
      <Txt variant="bodyBold" tint={tone[toneName].onFace} center numberOfLines={1} adjustsFontSizeToFit>
        {title}
      </Txt>
      <Txt variant="small" tint={tone[toneName].onFace} center numberOfLines={1}>
        {sub ?? ' '}
      </Txt>
    </Chunky>
  );

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Torki size={60} pose="wave" />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="heading" numberOfLines={1} adjustsFontSizeToFit>
            {t('app.name')}
          </Txt>
          <Txt variant="small" tint={streak > 1 ? color.go : color.inkSoft} numberOfLines={1} testID="map-streak">
            {streak > 1 ? t('game.streak', { count: streak }) : t('game.tagline')}
          </Txt>
        </View>
        <IconButton icon={music ? 'music' : 'musicOff'} label={t(music ? 'game.musicOn' : 'game.musicOff')} tone={music ? 'card' : 'quiet'} onPress={() => setMusicOn(!music)} testID={music ? 'map-music' : 'map-music-off'} />
        <IconButton icon="globe" label={t('game.language')} tone="card" onPress={() => setLanguage(language === 'ar' ? 'en' : 'ar')} testID="map-language" />
      </View>

      {isNew ? (
        <Chunky tone="card" depth="lg" round="xl" testID="welcome" faceStyle={{ padding: space.lg, gap: space.md, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', alignSelf: 'stretch', direction: 'ltr' }}>
            <Torki size={roomy ? 170 : 140} pose="wave" />
            <View style={{ width: roomy ? 220 : 150 }}>
              <Art id="cake" height={roomy ? 160 : 120} />
            </View>
          </View>
          <Txt variant="title" center>
            {t('game.welcome.title')}
          </Txt>
          <Txt center tint={color.inkSoft}>
            {t('game.welcome.body')}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.md }}>
            <Button label={t('game.hear')} icon="speaker" tone="card" onPress={() => speak(`${t('game.welcome.title')} ${t('game.welcome.body')}`, language)} testID="welcome-hear" />
            <Button label={t('game.welcome.start')} iconEnd="play" tone="go" size="lg" onPress={() => router.push('/build/cake' as Href)} testID="welcome-start" />
          </View>
        </Chunky>
      ) : next ? (
        <NextCard next={next} />
      ) : (
        <Chunky tone="card" depth="lg" round="xl" testID="all-won" faceStyle={{ padding: space.lg, gap: space.sm, alignItems: 'center' }}>
          <Torki size={140} pose="dance" />
          <Txt variant="title" center>
            {t('game.home.allWon')}
          </Txt>
        </Chunky>
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {door('sky', '/build', 'map-build', t('game.guide.title'), progress(counts.build), <Art id="rocket" height={112} />)}
        {door('go', '/world', 'map-free', t('game.world.title'), t('game.home.worlds'), <Art id="house" height={112} />)}
        {door('stop', '/adventures', 'map-adventures', t('game.home.adventures'), progress(counts.adventures), <Art id="fireengine" height={112} />)}
        {door('grape', '/islands', 'map-islands', t('game.home.islands'), progress(counts.islands), <View style={{ alignSelf: 'stretch' }}><BrickView items={getIsland('desert')!.build.map((brick) => ({ brick, isNew: false }))} dimOld={false} height={108} /></View>)}
        {door('warn', '/pictures', 'map-rain', t('game.rain.title'), progress(counts.pictures), <PictureThumb picture={PICTURES[1]} cell={12} />)}
        {door('ink', '/workshop', 'map-workshop', t('game.shop.title'), t('game.home.workshop'), <Art id="castle" height={112} />)}
        {door('card', '/real', 'map-real', t('game.real.title'), t('game.home.real'), <Torki pose="point" size={104} />)}
        {door('card', '/stickers', 'map-stickers', t('game.stickers.title'), progress({ won: book.filter((s) => s.earned).length, total: book.length }), <Torki pose="thumb" size={104} />)}
      </View>

      <Chunky tone="ink" depth="lg" round="xl" faceStyle={{ padding: space.md, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md }}>
        <View style={{ width: 100, backgroundColor: '#3A3558', borderRadius: 22, padding: space.sm, direction: 'ltr' }}>
          <BrickView items={modelBricks(WEEKLY.model!).map((brick) => ({ brick, isNew: false }))} dimOld={false} height={76} />
        </View>
        <View style={{ flex: 1, minWidth: 180, gap: 2 }}>
          <Txt variant="label" tint={color.warn}>
            {t('game.weekly.badge')}
          </Txt>
          <Txt variant="heading" tint={color.white}>
            {t('game.weekly.title', { name: t(`challenges.${WEEKLY.model}`) })}
          </Txt>
          {weeklyBest ? (
            <Txt variant="bodyBold" tint={color.warn}>
              {t('game.win.best', { time: clock(weeklyBest) })}
            </Txt>
          ) : null}
        </View>
        <Button label={t('game.weekly.play')} iconEnd="play" tone="warn" onPress={() => router.push(`/play/${WEEKLY.id}` as Href)} testID="weekly-play" />
      </Chunky>

      <Button label={t('game.grownUps')} icon="chart" tone="card" center onPress={() => router.push('/skills' as Href)} testID="map-grownups" />
    </Screen>
  );
}

/** The one thing to play now, so a child who opens the app never has to choose from a list. */
function NextCard({ next }: { next: NextUp }) {
  const { t } = useT();
  const name = {
    build: () => t(`game.guide.names.${next.id}`),
    mission: () => t(`game.mission.names.${next.id}`),
    story: () => t(`game.story.scenes.${next.id}`),
    island: () => t(`game.islands.${next.id}`),
    quest: () => t(`game.world.quests.${next.id}.name`),
  }[next.track]() as string;
  const kind = { build: 'game.guide.title', mission: 'game.mission.title', story: 'game.home.adventures', island: 'game.home.islands', quest: 'game.world.questsTitle' }[next.track];
  const go = () => router.push(next.href as Href);
  return (
    <Chunky tone="card" depth="lg" round="xl" onPress={go} accessibilityLabel={`${t('game.home.next')}: ${name}`} testID="next-up" faceStyle={{ padding: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <View style={{ flex: 1, maxWidth: 260, height: 150, justifyContent: 'center', direction: 'ltr' }}>
        {next.track === 'build' ? (
          <Art id={next.id} height={150} />
        ) : next.track === 'island' ? (
          <BrickView items={getIsland(next.id)!.build.map((brick) => ({ brick, isNew: false }))} dimOld={false} height={140} />
        ) : (
          <View style={{ alignItems: 'center' }}>
            <Torki size={140} pose={next.track === 'mission' ? 'cheer' : next.track === 'quest' ? 'dance' : 'point'} />
          </View>
        )}
      </View>
      <View style={{ flex: 1, gap: space.xs }}>
        <Txt variant="label" tint={color.inkSoft}>
          {t(kind)}
        </Txt>
        <Txt variant="title">{name}</Txt>
        <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: color.go, borderRadius: 999, paddingVertical: space.sm, paddingHorizontal: space.lg }}>
          <Txt variant="bodyBold" tint={color.white}>
            {t('game.home.play')}
          </Txt>
          <Icon name="play" size={22} tint={color.white} />
        </View>
      </View>
    </Chunky>
  );
}
