import { router, type Href } from 'expo-router';
import { View } from 'react-native';

import { Brickling, Chunky, color, Header, Screen, space, Torki, Txt } from '@/design';
import { MISSIONS } from '@/game/missions';
import { canOpen } from '@/game/open';
import { useGame } from '@/game/progress';
import { STORY, WORLDS } from '@/game/story';
import { StepTile } from '@/game/ui/StepTile';
import { useT } from '@/i18n';

const WORLD_LOOK = {
  journey: { tone: 'sky', tint: 'blue' },
  rescue: { tone: 'stop', tint: 'orange' },
  jungle: { tone: 'go', tint: 'purple' },
  pond: { tone: 'grape', tint: 'yellow' },
  ice: { tone: 'ink', tint: 'blue' },
} as const;

/** Torki's journeys and the rescue missions: one card for each world. */
export default function Adventures() {
  const { t } = useT();
  const stars = useGame((s) => s.stars);
  const missionIds = MISSIONS.map((m) => `mission-${m.id}`);

  return (
    <Screen header={<Header title={t('game.home.adventures') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      {WORLDS.map((world) => {
        const scenes = STORY.filter((x) => x.world === world);
        const ids = scenes.map((s) => `story-${s.id}`);
        return (
          <Chunky key={world} tone={WORLD_LOOK[world].tone} depth="lg" round="xl" faceStyle={{ padding: space.md, gap: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              {world === 'journey' ? <Torki size={76} pose="point" /> : <Brickling tint={WORLD_LOOK[world].tint} size={56} />}
              <View style={{ flex: 1 }}>
                <Txt variant="title" tint={color.white}>
                  {t(`game.story.worlds.${world}.title`)}
                </Txt>
                <Txt variant="small" tint={color.white}>
                  {t(`game.story.worlds.${world}.body`)}
                </Txt>
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {scenes.map((scene, i) => (
                <StepTile key={scene.id} n={i + 1} label={t(`game.story.scenes.${scene.id}`) as string} open={canOpen(stars, ids, i)} won={stars[ids[i]] ?? 0} face="warn" onPress={() => router.push(`/story/${scene.id}` as Href)} testID={ids[i]} basis={130} />
              ))}
            </View>
          </Chunky>
        );
      })}

      <Chunky tone="warn" depth="lg" round="xl" faceStyle={{ padding: space.md, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Torki size={76} pose="cheer" />
          <View style={{ flex: 1 }}>
            <Txt variant="title">{t('game.mission.title')}</Txt>
            <Txt variant="small">{t('game.mission.body')}</Txt>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {MISSIONS.map((mission, i) => (
            <StepTile key={mission.id} n={i + 1} label={t(`game.mission.names.${mission.id}`) as string} open={canOpen(stars, missionIds, i)} won={stars[missionIds[i]] ?? 0} face="stop" onPress={() => router.push(`/mission/${mission.id}` as Href)} testID={missionIds[i]} basis={130} />
          ))}
        </View>
      </Chunky>
    </Screen>
  );
}
