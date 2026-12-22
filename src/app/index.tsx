import { Torki } from '@/design/art/Torki';
import { router, type Href } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';

import { BrickView, Brickling, Button, Chunky, color, Icon, Screen, space, tone, Txt, IconButton } from '@/design';
import { ISLANDS, modelBricks, WEEKLY } from '@/game/levels';
import { MISSIONS } from '@/game/missions';
import { doneOnIsland, stickers, useGame } from '@/game/progress';
import { speak } from '@/game/speak';
import { STORY, WORLDS } from '@/game/story';

const WORLD_LOOK = {
  journey: { tone: 'sky', tint: 'blue' },
  rescue: { tone: 'stop', tint: 'orange' },
  jungle: { tone: 'go', tint: 'purple' },
  pond: { tone: 'grape', tint: 'yellow' },
  ice: { tone: 'ink', tint: 'blue' },
} as const;
import { Stars } from '@/game/ui/Stars';
import { clock } from '@/game/ui/format';
import { useT } from '@/i18n';
import { useApp } from '@/state';

/** The first screen: a map of islands. One tap and the child is playing. */
export default function IslandMap() {
  const { t, language } = useT();
  const setLanguage = useApp((s) => s.setLanguage);
  const stars = useGame((s) => s.stars);
  const weeklyBest = useGame((s) => s.bestMs[WEEKLY.id]);
  const streak = useGame((s) => s.streak);
  const music = useGame((s) => s.music);
  const setMusicOn = useGame((s) => s.setMusicOn);
  const roomy = useWindowDimensions().width >= 480;
  const book = stickers(stars);
  // A child who has not won anything yet gets a hello from Turki and one big button to begin.
  const isNew = useGame((s) => s.ready) && Object.keys(stars).length === 0;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            direction: 'ltr',
          }}
        >
          {roomy ? <Brickling tint="yellow" size={32} /> : null}
          <Torki size={64} pose="wave" />
          {roomy ? <Brickling tint="red" size={32} mood="calm" /> : null}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt variant="heading" numberOfLines={1} adjustsFontSizeToFit>
            {t('app.name')}
          </Txt>
          <Txt variant="small" tint={streak > 1 ? color.go : color.inkSoft} numberOfLines={1} testID="map-streak">
            {streak > 1 ? t('game.streak', { count: streak }) : t('game.tagline')}
          </Txt>
        </View>
        <IconButton icon={music ? 'music' : 'musicOff'} label={t(music ? 'game.musicOn' : 'game.musicOff')} tone={music ? 'card' : 'quiet'} onPress={() => setMusicOn(!music)} testID={music ? 'map-music' : 'map-music-off'} />
        <Button label={t('game.language')} icon="globe" tone="card" onPress={() => setLanguage(language === 'ar' ? 'en' : 'ar')} testID="map-language" />
      </View>

      {isNew ? (
        <Chunky tone="card" depth="lg" round="xl" testID="welcome" faceStyle={{ padding: space.lg, gap: space.md, alignItems: 'center' }}>
          <Torki size={roomy ? 170 : 140} pose="wave" />
          <Txt variant="title" center>
            {t('game.welcome.title')}
          </Txt>
          <Txt center tint={color.inkSoft}>
            {t('game.welcome.body')}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.md }}>
            <Button label={t('game.hear')} icon="chat" tone="card" onPress={() => speak(`${t('game.welcome.title')} ${t('game.welcome.body')}`, language)} testID="welcome-hear" />
            <Button label={t('game.welcome.start')} iconEnd="play" tone="go" size="lg" onPress={() => router.push('/play/space-1' as Href)} testID="welcome-start" />
          </View>
        </Chunky>
      ) : null}

      <Chunky tone="warn" depth="lg" round="xl" faceStyle={{ padding: space.lg, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Torki size={92} pose="cheer" />
          <View style={{ flex: 1 }}>
            <Txt variant="title">{t('game.mission.title')}</Txt>
            <Txt>{t('game.mission.body')}</Txt>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {MISSIONS.map((mission, i) => {
            const won = stars[`mission-${mission.id}`] ?? 0;
            const open = i === 0 || Boolean(stars[`mission-${MISSIONS[i - 1].id}`]);
            return (
              <Chunky
                key={mission.id}
                tone={open ? 'card' : 'quiet'}
                depth="lg"
                onPress={open ? () => router.push(`/mission/${mission.id}` as Href) : undefined}
                testID={`mission-${mission.id}`}
                style={{ flexGrow: 1, flexBasis: 150 }}
                faceStyle={{ padding: space.md, alignItems: 'center', gap: 2, minHeight: 96, justifyContent: 'center' }}
              >
                {open ? <Txt variant="title">{i + 1}</Txt> : <Icon name="lock" size={28} tint={color.inkFaint} />}
                <Txt variant="label" center tint={open ? color.inkSoft : color.inkFaint}>
                  {t(`game.mission.names.${mission.id}`)}
                </Txt>
                {won ? <Stars count={won} size={18} /> : null}
              </Chunky>
            );
          })}
        </View>
      </Chunky>

      {WORLDS.map((world) => (
        <Chunky key={world} tone={WORLD_LOOK[world].tone} depth="lg" round="xl" faceStyle={{ padding: space.lg, gap: space.md }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
            }}
          >
            {world === 'journey' ? <Torki size={92} pose="point" /> : <Brickling tint={WORLD_LOOK[world].tint} size={64} />}
            <View style={{ flex: 1 }}>
              <Txt variant="title" tint={color.white}>
                {t(`game.story.worlds.${world}.title`)}
              </Txt>
              <Txt tint={color.white}>{t(`game.story.worlds.${world}.body`)}</Txt>
            </View>
            <Brickling tint="yellow" size={48} mood="calm" />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            {STORY.filter((x) => x.world === world).map((scene, i, list) => {
              const won = stars[`story-${scene.id}`] ?? 0;
              const open = i === 0 || Boolean(stars[`story-${list[i - 1].id}`]);
              return (
                <Chunky
                  key={scene.id}
                  tone={open ? 'card' : 'quiet'}
                  depth="lg"
                  onPress={open ? () => router.push(`/story/${scene.id}` as Href) : undefined}
                  testID={`story-${scene.id}`}
                  style={{ flexGrow: 1, flexBasis: 170 }}
                  faceStyle={{
                    padding: space.md,
                    alignItems: 'center',
                    gap: 2,
                    minHeight: 96,
                    justifyContent: 'center',
                  }}
                >
                  {open ? <Txt variant="title">{i + 1}</Txt> : <Icon name="lock" size={28} tint={color.inkFaint} />}
                  <Txt variant="label" center tint={open ? color.inkSoft : color.inkFaint}>
                    {t(`game.story.scenes.${scene.id}`)}
                  </Txt>
                  {won ? <Stars count={won} size={18} /> : null}
                </Chunky>
              );
            })}
          </View>
        </Chunky>
      ))}

      <Txt variant="display" accessibilityRole="header">
        {t('game.pick')}
      </Txt>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.lg }}>
        {ISLANDS.map((island) => {
          const done = doneOnIsland(stars, island.id);
          const total = island.levels.length;
          const tint = tone[island.soon ? 'quiet' : island.tone];
          return (
            <Chunky
              key={island.id}
              tone={island.soon ? 'quiet' : island.tone}
              depth="lg"
              round="xl"
              onPress={island.soon ? undefined : () => router.push(`/island/${island.id}` as Href)}
              testID={`island-${island.id}`}
              style={{
                flexGrow: 1,
                flexBasis: 260,
                minHeight: island.soon ? 120 : 250,
              }}
              faceStyle={{ padding: space.lg, gap: space.sm }}
            >
              {island.soon ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.md,
                    flex: 1,
                  }}
                >
                  <Icon name="lock" size={30} tint={color.inkSoft} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="heading" tint={color.inkSoft}>
                      {t(`game.islands.${island.id}`)}
                    </Txt>
                    <Txt variant="small" tint={color.inkSoft}>
                      {t('game.soon')}
                    </Txt>
                  </View>
                </View>
              ) : (
                <>
                  <View
                    style={{
                      backgroundColor: tint.tint,
                      borderRadius: 22,
                      padding: space.sm,
                      direction: 'ltr',
                    }}
                  >
                    <BrickView
                      items={island.build.map((brick, i) => ({
                        brick,
                        isNew: false,
                        ghost: i >= done,
                      }))}
                      dimOld={false}
                      height={150}
                    />
                  </View>
                  <Txt variant="title" tint={tint.onFace}>
                    {t(`game.islands.${island.id}`)}
                  </Txt>
                  <Txt variant="bodyBold" tint={tint.onFace}>
                    {t('game.piecesOf', { done, total })}
                  </Txt>
                </>
              )}
            </Chunky>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.lg }}>
        {(
          [
            ['go', '/world', 'map-free', 'game.world.title', 'game.world.card', 'house'],
            ['grape', '/workshop', 'map-workshop', 'game.shop.title', 'game.shop.card', 'pyramid'],
            ['stop', '/pictures', 'map-rain', 'game.rain.title', 'game.rain.body', 'stairs'],
          ] as const
        ).map(([toneName, href, testID, title, body, picture]) => (
          <Chunky
            key={href}
            tone={toneName}
            depth="lg"
            round="xl"
            onPress={() => router.push(href as Href)}
            testID={testID}
            style={{ flexGrow: 1, flexBasis: 300 }}
            faceStyle={{
              padding: space.lg,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.lg,
            }}
          >
            <View
              style={{
                width: 110,
                backgroundColor: tone[toneName].tint,
                borderRadius: 22,
                padding: space.sm,
                direction: 'ltr',
              }}
            >
              <BrickView
                items={modelBricks(picture).map((brick) => ({
                  brick,
                  isNew: false,
                }))}
                dimOld={false}
                height={84}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Txt variant="title" tint={color.white}>
                {t(title)}
              </Txt>
              <Txt tint={color.white}>{t(body)}</Txt>
            </View>
            <Icon name="next" size={32} tint={color.white} />
          </Chunky>
        ))}
      </View>

      <Chunky
        tone="ink"
        depth="lg"
        round="xl"
        faceStyle={{
          padding: space.lg,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: space.lg,
        }}
      >
        <View
          style={{
            width: 150,
            backgroundColor: '#3A3558',
            borderRadius: 22,
            padding: space.sm,
            direction: 'ltr',
          }}
        >
          <BrickView
            items={modelBricks(WEEKLY.model!).map((brick) => ({
              brick,
              isNew: false,
            }))}
            dimOld={false}
            height={110}
          />
        </View>
        <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
          <Txt variant="label" tint={color.warn}>
            {t('game.weekly.badge')}
          </Txt>
          <Txt variant="title" tint={color.white}>
            {t('game.weekly.title', { name: t(`challenges.${WEEKLY.model}`) })}
          </Txt>
          <Txt tint="#DCD9E6">{t('game.weekly.body')}</Txt>
          {weeklyBest ? (
            <Txt variant="bodyBold" tint={color.warn}>
              {t('game.win.best', { time: clock(weeklyBest) })}
            </Txt>
          ) : null}
        </View>
        <Button label={t('game.weekly.play')} iconEnd="play" tone="warn" size="lg" onPress={() => router.push(`/play/${WEEKLY.id}` as Href)} testID="weekly-play" />
      </Chunky>

      <Chunky tone="sky" depth="lg" round="xl" onPress={() => router.push('/real' as Href)} testID="map-real" faceStyle={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <Torki pose="point" size={84} />
        <View style={{ flex: 1 }}>
          <Txt variant="title" tint={color.white}>
            {t('game.real.title')}
          </Txt>
          <Txt tint={color.white}>{t('game.real.body')}</Txt>
        </View>
        <Icon name="next" size={32} tint={color.white} />
      </Chunky>

      <Chunky tone="warn" depth="lg" round="xl" onPress={() => router.push('/stickers' as Href)} testID="map-stickers" faceStyle={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <Torki pose="thumb" size={84} />
        <View style={{ flex: 1 }}>
          <Txt variant="title">{t('game.stickers.title')}</Txt>
          <Txt variant="bodyBold">{t('game.stickers.body', { count: book.filter((s) => s.earned).length, total: book.length })}</Txt>
        </View>
        <Icon name="next" size={32} tint={color.ink} />
      </Chunky>

      <Button label={t('game.grownUps')} icon="chart" tone="card" center onPress={() => router.push('/skills' as Href)} testID="map-grownups" />
    </Screen>
  );
}
