import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import type { Brick } from '@/domain/challenges';
import { Brickling, Button, Chunky, color, IconButton, Screen, space, Txt } from '@/design';
import { useGame } from '@/game/progress';
import { cheer } from '@/game/sound';
import { findPath, getScene, heightAt, STORY } from '@/game/story';
import { Builder3D } from '@/game/ui/Builder3D';
import { Stars } from '@/game/ui/Stars';
import { useT } from '@/i18n';

export default function Story() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <StoryScene key={String(id)} id={String(id)} />;
}

function StoryScene({ id }: { id: string }) {
  const { t } = useT();
  const scene = getScene(id);
  const win = useGame((s) => s.win);
  const [built, setBuilt] = useState<Brick[]>([]);
  const [walk, setWalk] = useState<{ key: number; actorId: string; path: { x: number; y: number; layer: number }[] } | null>(null);
  const [arrived, setArrived] = useState<{ x: number; y: number; layer: number } | null>(null);
  const [done, setDone] = useState(false);
  const walking = useRef(false);

  const path = useMemo(() => (scene ? findPath(scene, built) : null), [scene, built]);

  // The moment a way exists, Torki sets off.
  useEffect(() => {
    if (!path || walking.current || done) return;
    walking.current = true;
    const go = setTimeout(() => setWalk({ key: Date.now(), actorId: 'torki', path }), 650);
    return () => {
      clearTimeout(go);
      walking.current = false;
    };
  }, [path, done]);

  // Automated checks can finish a scene the way a child's last brick would.
  useEffect(() => {
    const g = globalThis as { __torkiBuild?: (bricks: Brick[]) => void };
    g.__torkiBuild = setBuilt;
    return () => {
      delete g.__torkiBuild;
    };
  }, []);

  // Characters stand on the land they started on; only walking changes that.
  const actors = useMemo(() => {
    if (!scene) return [];
    const torki = arrived ?? { ...scene.torki, layer: heightAt(scene.land, scene.torki.x, scene.torki.y) };
    return [
      { id: 'torki', tint: 'blue' as const, ...torki },
      { id: 'friend', tint: 'yellow' as const, ...scene.friend, layer: heightAt(scene.land, scene.friend.x, scene.friend.y) },
    ];
  }, [scene, arrived]);

  if (!scene) {
    return (
      <Screen>
        <Button label={t('game.win.map')} onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const next = STORY[STORY.findIndex((s) => s.id === scene.id) + 1];
  const onWalkDone = () => {
    const last = walk?.path[walk.path.length - 1];
    if (last) setArrived(last);
    cheer();
    win(`story-${scene.id}`, 3);
    setTimeout(() => setDone(true), 900);
  };

  return (
    <Screen
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <IconButton icon="close" label={t('common.close')} onPress={leave} testID="story-close" />
          <Txt variant="heading" style={{ flex: 1 }}>
            {t(`game.story.scenes.${scene.id}`)}
          </Txt>
        </View>
      }>
      {done ? (
        <Chunky tone="go" depth="lg" round="xl" faceStyle={{ padding: space.lg, alignItems: 'center', gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', direction: 'ltr' }}>
            <Brickling tint="blue" size={72} />
            <Brickling tint="yellow" size={72} />
          </View>
          <Txt variant="title" tint={color.white} center testID="story-done">
            {t('game.story.together')}
          </Txt>
          <Stars count={3} size={40} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, justifyContent: 'center' }}>
            {next ? (
              <Button label={t('game.story.next')} iconEnd="next" tone="card" size="lg" onPress={() => router.replace(`/story/${next.id}` as Href)} testID="story-next" />
            ) : (
              <Txt tint={color.white} center>
                {t('game.story.more')}
              </Txt>
            )}
            <Button label={t('game.win.map')} tone="card" onPress={leave} testID="story-leave" />
          </View>
        </Chunky>
      ) : (
        <Chunky tone="card" faceStyle={{ padding: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Brickling tint="blue" size={48} mood="calm" />
          <View style={{ flex: 1 }}>
            <Txt variant="bodyBold">{t(`game.story.goals.${scene.id}`)}</Txt>
            <Txt variant="small" tint={color.inkSoft}>
              {t('game.story.rule')}
            </Txt>
          </View>
        </Chunky>
      )}
      <Builder3D
        colors={scene.colors}
        sizes={scene.sizes}
        fixed={scene.land}
        water={scene.water}
        actors={actors}
        blocked={actors}
        walk={walk}
        onWalkDone={onWalkDone}
        onChange={setBuilt}
        locked={Boolean(walk)}
        height={440}
      />
    </Screen>
  );
}
