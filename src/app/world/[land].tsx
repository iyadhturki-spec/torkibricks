import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { storage } from '@/data/storage';
import { fromLayers, type Brick } from '@/domain/challenges';
import { brick as brickColors, Button, color, Header, Screen, space, Txt } from '@/design';
import { brushCells, brushed, BRUSHES, gather, GROUND_COLOR, groundLand, groundPaint, groundWater, NO_GROUND, type Brush, type Ground } from '@/game/ground';
import { useGame } from '@/game/progress';
import { SHELF_ROOM, type Model } from '@/game/shelf';
import { KINDS } from '@/game/catalogue';
import { ALL_COLORS, ALL_SIZES, carryOver, friendStarts, getLand, wander, worldFriends, type WorldLand } from '@/game/quests';
import { floorOf, heightAt, type Node } from '@/game/story';
import { Builder3D } from '@/game/ui/Builder3D';
import { useT } from '@/i18n';

export default function WorldRoute() {
  const { land } = useLocalSearchParams<{ land: string }>();
  const found = getLand(String(land));
  if (!found) {
    return (
      <Screen>
        <Button label="OK" onPress={() => router.replace('/')} />
      </Screen>
    );
  }
  return <World key={found.id} land={found} />;
}

/** Builds on the big table, in plate heights. */
const keyOf = (land: WorldLand) => `world.v3.${land.id}`;
/** Where a build was kept on the small table: first in whole brick layers, then in plates. */
const smallKeyOf = (land: WorldLand) => `world.v2.${land.id}`;
const oldKeyOf = (land: WorldLand) => (land.id === 'meadow' ? 'free.v1' : `world.v1.${land.id}`);
const groundKeyOf = (land: WorldLand) => `world.v3.${land.id}.ground`;
const nightKeyOf = (land: WorldLand) => `world.v3.${land.id}.night`;
const read = async (land: WorldLand): Promise<Brick[]> => {
  const now = await storage.get(keyOf(land));
  if (now) return JSON.parse(now) as Brick[];
  const small = await storage.get(smallKeyOf(land));
  if (small) return carryOver(land, JSON.parse(small) as Brick[]);
  const old = await storage.get(oldKeyOf(land));
  return old ? carryOver(land, fromLayers(JSON.parse(old) as Brick[])) : [];
};

/** One of the child's own lands: every piece, every colour, no goal. The ground can be painted and shaped, and the friends who have moved in walk about on whatever is built. */
function World({ land }: { land: WorldLand }) {
  const { t } = useT();
  const stars = useGame((s) => s.stars);
  const looks = useMemo(() => worldFriends(stars), [stars]);
  const [saved, setSaved] = useState<Brick[] | null>(null);
  const [round, setRound] = useState(0);
  const [places, setPlaces] = useState<Node[]>([]);
  const [ground, setGround] = useState<Ground>(NO_GROUND);
  const [night, setNight] = useState(false);
  // One shelf for all six worlds, so a model built in one can be stamped in another.
  const [models, setModels] = useState<Model[]>([]);
  useEffect(() => {
    storage
      .get('shelf.v1')
      .then((raw) => setModels(raw ? (JSON.parse(raw) as Model[]) : []))
      .catch(() => undefined);
  }, []);
  const shelve = (next: Model[]) => {
    setModels(next);
    void storage.set('shelf.v1', JSON.stringify(next));
  };
  const built = useRef<Brick[]>([]);

  // The land as it is now: its own ground plus what the child raised, painted or flooded.
  const now = useMemo(() => {
    const fixed = [...land.land, ...groundLand(ground, land.land)];
    return { ...land, land: fixed, water: groundWater(ground, land.land, land.water), paint: groundPaint(ground, land.land) };
  }, [land, ground]);
  const live = useRef(now);
  live.current = now;

  useEffect(() => {
    Promise.all([read(land), storage.get(groundKeyOf(land)), storage.get(nightKeyOf(land))])
      .catch(() => [[] as Brick[], null, null] as const)
      .then(([bricks, rawGround, rawNight]) => {
        const g = rawGround ? (JSON.parse(rawGround) as Ground) : NO_GROUND;
        built.current = bricks;
        setGround(g);
        setNight(rawNight === '1');
        setSaved(bricks);
        setPlaces(friendStarts({ ...land, land: [...land.land, ...groundLand(g, land.land)], water: groundWater(g, land.land, land.water) }, bricks, looks.length));
      });
    // The friends are placed once, when the world opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [land]);

  // Now and then one friend takes a hop. If the ground under someone was taken away, he comes down first.
  useEffect(() => {
    if (!saved) return;
    let turn = 0;
    const beat = setInterval(() => {
      setPlaces((before) => {
        if (before.length === 0) return before;
        const here = live.current;
        const all = [...here.land, ...built.current];
        const floor = floorOf(here, built.current, [], false, land.size);
        const i = turn++ % before.length;
        return before.map((at, n) => {
          const stood = floor(at.x, at.y, at.layer) ? at : { ...at, layer: heightAt(all, at.x, at.y) };
          return n === i ? wander(here, built.current, stood, before.filter((_, k) => k !== n), Math.random()) : stood;
        });
      });
    }, 700);
    return () => clearInterval(beat);
  }, [saved, land]);

  const actors = useMemo(() => places.map((at, i) => ({ id: `f${i}`, ...looks[i], small: i > 0, moves: true, ...at })), [places, looks]);

  const extras = useMemo(
    () => [
      {
        id: 'ground',
        label: t('game.world.ground.mode') as string,
        hint: t('game.world.ground.hint') as string,
        drag: true,
        options: BRUSHES.map((b) => ({
          id: b,
          label: t(`game.world.ground.brushes.${b}`) as string,
          swatch: b === 'water' ? '#6FC3EE' : b === 'raise' || b === 'lower' ? undefined : brickColors[GROUND_COLOR[b]].top,
        })),
        onSpot: (cell: { x: number; y: number }, option?: string) => {
          const brush = (option ?? 'grass') as Brush;
          // Hills go up one stud at a time, so they can be shaped; paint covers four studs.
          const cells = brushCells(cell, land.size, brush === 'raise' || brush === 'lower' ? 1 : 2);
          const busy = (x: number, y: number) => built.current.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.d);
          setGround((g) => {
            const next = brushed(g, cells, brush, busy);
            if (next !== g) void storage.set(groundKeyOf(land), JSON.stringify(next));
            return next;
          });
        },
      },
      {
        id: 'friends',
        label: t('game.world.friendsMode') as string,
        hint: t('game.world.friendsHint') as string,
        onSpot: (cell: { x: number; y: number }) => {
          const here = live.current;
          const all = [...here.land, ...built.current];
          const floor = floorOf(here, built.current, [], false, land.size);
          const stand = (x: number, y: number) => {
            const layer = heightAt(all, x, y);
            return floor(x, y, layer) ? layer : null;
          };
          setPlaces((before) => {
            const spots = gather(stand, cell, land.size, before.length);
            return before.map((at, i) => spots[i] ?? at);
          });
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [land, t],
  );

  return (
    <Screen header={<Header title={t(`game.world.lands.${land.id}`) as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <Txt variant="small" tint={color.inkSoft} center>
        {t('game.world.saved')} {t('game.b3d.travel')}
      </Txt>
      {saved ? (
        <Builder3D
          key={round}
          scenery={land.scenery}
          colors={ALL_COLORS}
          sizes={ALL_SIZES}
          kinds={KINDS}
          size={land.size}
          initial={saved}
          fixed={now.land}
          water={now.water}
          ground={now.paint}
          night={night}
          photo={`my-${land.id}.png`}
          extras={extras}
          shelf={{ models, room: SHELF_ROOM, onSave: (m) => shelve([...models, m]), onRemove: (i) => shelve(models.filter((_, k) => k !== i)) }}
          actors={actors}
          blocked={actors}
          height={460}
          onChange={(bricks) => {
            built.current = bricks;
            void storage.set(keyOf(land), JSON.stringify(bricks));
          }}
        />
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center' }}>
        <Button
          label={t(night ? 'game.world.day' : 'game.world.night')}
          tone="card"
          onPress={() => {
            void storage.set(nightKeyOf(land), night ? '0' : '1');
            setNight(!night);
          }}
          testID="world-night"
        />
        <Button
          label={t('game.b3d.clear')}
          icon="trash"
          tone="quiet"
          onPress={() => {
            void storage.set(keyOf(land), '[]');
            void storage.set(groundKeyOf(land), JSON.stringify(NO_GROUND));
            built.current = [];
            setGround(NO_GROUND);
            setSaved([]);
            setRound(round + 1);
          }}
          testID="free-clear"
        />
      </View>
    </Screen>
  );
}
