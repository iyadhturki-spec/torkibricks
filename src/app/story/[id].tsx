import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import type { Brick } from '@/domain/challenges';
import { BrickView, Brickling, Torki, Button, Chunky, color, IconButton, Screen, space, Txt } from '@/design';
import { matchedCount, matchesGoal } from '@/game/build3d';
import { useGame } from '@/game/progress';
import { hurray } from '@/game/hurray';
import { click, siren, splash, thud } from '@/game/sound';
import { findPath, getScene, heightAt, helperPath, landOf, STORY, truckStart, type HelperKind } from '@/game/story';
import { Builder3D } from '@/game/ui/Builder3D';
import { Stars } from '@/game/ui/Stars';
import { HearButton } from '@/game/ui/HearButton';
import { useT } from '@/i18n';

export default function Story() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <StoryScene key={String(id)} id={String(id)} />;
}

type Place = { x: number; y: number; layer: number };

const HELPER_LOOK: Record<HelperKind, { tint: 'orange' | 'white' | 'black' | 'brown' | 'yellow'; hat: 'fire' | 'police' | 'gorilla' | 'monkey' | 'duck' | 'penguin'; card: 'orange' | 'blue' | 'purple' | 'yellow' }> = {
  firefighter: { tint: 'orange', hat: 'fire', card: 'orange' },
  police: { tint: 'white', hat: 'police', card: 'blue' },
  gorilla: { tint: 'black', hat: 'gorilla', card: 'purple' },
  monkey: { tint: 'brown', hat: 'monkey', card: 'orange' },
  duck: { tint: 'yellow', hat: 'duck', card: 'yellow' },
  penguin: { tint: 'black', hat: 'penguin', card: 'blue' },
};

function StoryScene({ id }: { id: string }) {
  const { t } = useT();
  const scene = getScene(id);
  const win = useGame((s) => s.win);
  const [built, setBuilt] = useState<Brick[]>([]);
  const [walk, setWalk] = useState<{
    key: number;
    actorId: string;
    path: Place[];
  } | null>(null);
  const [arrived, setArrived] = useState<Place | null>(null);
  const [helperAt, setHelperAt] = useState<Place | null>(null);
  /** The fire is out, or the cars have stopped. Scenes without trouble start cleared. */
  const [cleared, setCleared] = useState(!scene?.hazard);
  /** Where the finished truck stands; null until the child has built it. */
  const [truck, setTruck] = useState<Place | null>(null);
  const [table, setTable] = useState(0);
  const [done, setDone] = useState(false);
  const busy = useRef(false);

  // The child's bricks match the model: they become the real truck, and the firefighter jumps in.
  useEffect(() => {
    if (!scene?.truck || truck || !matchesGoal(built, scene.truck)) return;
    const spot = truckStart(built);
    const start = helperPath(scene, [], spot) ? spot : scene.helper!.at;
    hurray();
    setTruck({ ...start, layer: heightAt(scene.land, start.x, start.y) });
    setBuilt([]);
    setTable((n) => n + 1);
  }, [scene, built, truck]);

  // Who moves next: first the helper (or the truck) to the trouble, then Torki to his friend.
  const move = useMemo(() => {
    if (!scene || done) return null;
    if (!cleared) {
      const path = scene.truck ? (truck ? helperPath(scene, [], truck) : null) : helperPath(scene, built);
      return path ? { actorId: scene.truck ? 'truck' : 'helper', path } : null;
    }
    const path = findPath(scene, built, true);
    return path ? { actorId: 'torki', path } : null;
  }, [scene, built, cleared, truck, done]);

  useEffect(() => {
    if (!move || busy.current) return;
    const go = setTimeout(() => {
      busy.current = true;
      if (move.actorId !== 'torki') siren();
      setWalk({ key: Date.now(), ...move });
    }, 650);
    return () => clearTimeout(go);
  }, [move]);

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
    const on = (s: { x: number; y: number }) => ({
      ...s,
      layer: heightAt(scene.land, s.x, s.y),
    });
    const list: NonNullable<Parameters<typeof Builder3D>[0]['actors']> = [
      { id: 'torki', tint: 'blue', hat: 'torki', ...(arrived ?? on(scene.torki)) },
      { id: 'friend', tint: scene.world === 'pond' ? 'red' : 'yellow', ...on(scene.friend) },
    ];
    // Once the truck exists the firefighter is inside it.
    if (scene.helper && !(scene.truck && truck)) {
      const look = HELPER_LOOK[scene.helper.kind];
      list.push({ id: 'helper', tint: look.tint, hat: look.hat, ...(helperAt ?? on(scene.helper.at)) });
    }
    if (truck)
      list.push({
        id: 'truck',
        tint: 'red',
        kind: 'truck',
        ...(helperAt ?? truck),
      });
    const trouble = scene.hazard?.kind;
    if (scene.hazard && !cleared && trouble && trouble !== 'traffic') {
      scene.hazard.cells.forEach((c, i) => list.push({ id: `${trouble}${i}`, tint: 'orange', kind: trouble, ...on(c) }));
    }
    (scene.hazard?.cars ?? []).forEach((c, i) =>
      list.push({
        id: `car${i}`,
        tint: i % 2 ? 'purple' : 'yellow',
        kind: 'car',
        sway: cleared ? 0 : 1.6,
        ...on(c),
      }),
    );
    return list;
  }, [scene, arrived, helperAt, truck, cleared]);

  // No bricks on characters, on the fire or on the road.
  const blocked = useMemo(() => {
    if (!scene) return [];
    const hazard = (scene.hazard?.cells ?? []).map((c) => ({
      ...c,
      layer: heightAt(scene.land, c.x, c.y),
    }));
    // The place where the vine ladder will hang stays free too.
    const ladder = (scene.reward ?? []).flatMap((b) => {
      const out: Place[] = [];
      for (let x = b.x; x < b.x + b.w; x++) for (let y = b.y; y < b.y + b.d; y++) out.push({ x, y, layer: b.z });
      return out;
    });
    return [...actors.filter((a) => !a.kind || a.kind === 'brickling' || a.kind === 'truck'), ...hazard, ...ladder];
  }, [scene, actors]);

  if (!scene) {
    return (
      <Screen>
        <Button label={t('game.win.map')} onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const sameWorld = STORY.filter((x) => x.world === scene.world);
  const next = sameWorld[sameWorld.findIndex((x) => x.id === scene.id) + 1];
  const onWalkDone = () => {
    const last = walk?.path[walk.path.length - 1];
    if (walk?.actorId !== 'torki') {
      // The helper has arrived: the fire goes out, or the cars stop. Now it is Torki's turn.
      if (last) setHelperAt(last);
      const trouble = scene.hazard?.kind;
      if (trouble === 'fire') splash();
      else if (trouble === 'rock' || trouble === 'ice') thud();
      else if (trouble === 'rope') click();
      setTimeout(() => {
        setCleared(true);
        setWalk(null);
        busy.current = false;
      }, 500);
      return;
    }
    if (last) setArrived(last);
    hurray();
    win(`story-${scene.id}`, 3);
    setTimeout(() => setDone(true), 900);
  };
  const helperKind = scene.helper?.kind;
  const land = landOf(scene, cleared);
  const stage = !scene.hazard ? 'goals' : cleared ? 'after' : 'goals';
  const truckRight = scene.truck && !truck ? matchedCount(built, scene.truck) : 0;

  return (
    <Screen
      stage
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <IconButton icon="close" label={t('common.close')} onPress={leave} testID="story-close" />
          <Txt variant="heading" style={{ flex: 1 }}>
            {t(`game.story.scenes.${scene.id}`)}
          </Txt>
        </View>
      }
    >
      {done ? (
        <Chunky tone="go" depth="lg" round="xl" faceStyle={{ padding: space.lg, alignItems: 'center', gap: space.sm }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-end',
              direction: 'ltr',
            }}
          >
            <Torki size={110} pose="cheer" />
            <Brickling tint="yellow" size={72} />
          </View>
          <Txt variant="title" tint={color.white} center testID="story-done">
            {t('game.story.together')}
          </Txt>
          <Stars count={3} size={40} />
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: space.md,
              justifyContent: 'center',
            }}
          >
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
        <Chunky
          tone="card"
          faceStyle={{
            padding: space.sm,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.md,
          }}
        >
          {helperKind ? <Brickling tint={HELPER_LOOK[helperKind].card} size={44} mood="calm" /> : <Torki size={52} />}
          <View style={{ flex: 1 }}>
            <Txt variant="bodyBold" testID="story-goal">
              {t(`game.story.${stage}.${scene.id}`)}
            </Txt>
            <Txt variant="small" tint={color.inkSoft}>
              {scene.truck && !truck
                ? t('game.b3d.right', {
                    n: truckRight,
                    total: scene.truck.length,
                  })
                : t('game.story.rule')}
            </Txt>
          </View>
          <HearButton text={t(`game.story.${stage}.${scene.id}`) as string} />
          {scene.truck && !truck ? (
            <View
              style={{
                width: 104,
                backgroundColor: color.paperDeep,
                borderRadius: 18,
                padding: space.xs,
                direction: 'ltr',
              }}
            >
              <BrickView items={scene.truck.map((brick) => ({ brick, isNew: false }))} dimOld={false} height={72} />
            </View>
          ) : null}
        </Chunky>
      )}
      <Builder3D key={table} scenery={scene.world} colors={scene.colors} sizes={scene.sizes} fixed={land} water={scene.water} actors={actors} blocked={blocked} walk={walk} onWalkDone={onWalkDone} onChange={setBuilt} locked={Boolean(walk)} finished={done} />
    </Screen>
  );
}
