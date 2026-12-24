import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { storage } from '@/data/storage';
import { fromLayers, type Brick } from '@/domain/challenges';
import { brick as brickColors, Button, Header, IconButton, Screen, Sheet, space, Torki, Txt } from '@/design';
import { GUIDED, piecesIn, starOf } from '@/game/bigbuilds';
import { brushCells, brushed, BRUSHES, type Car, carsFor, drive, gather, GROUND_COLOR, groundLand, groundPaint, groundWater, NO_GROUND, roadSpots, startGround, type Brush, type Ground } from '@/game/ground';
import { useGame } from '@/game/progress';
import { SHELF_ROOM, toModel, type Model } from '@/game/shelf';
import { KINDS } from '@/game/catalogue';
import { ALL_COLORS, ALL_SIZES, carryOver, friendStarts, getLand, wander, worldFriends, type WorldLand } from '@/game/quests';
import { speak } from '@/game/speak';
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

const standsOn = (built: Brick[]) => (x: number, y: number) => built.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.d);
/** One beat of the world: a friend may hop, and every car rolls on by one stud. */
const BEAT_MS = 700;
const CAR_TINTS = ['red', 'yellow', 'blue'] as const;

/** One of the child's own lands: every piece, every colour, no goal. The ground can be painted and shaped, and the friends who have moved in walk about on whatever is built. */
function World({ land }: { land: WorldLand }) {
  const { t, language } = useT();
  const ideas = t('game.world.ideas', { returnObjects: true }) as unknown as string[];
  const [idea, setIdea] = useState<number | null>(null);
  const [erasing, setErasing] = useState(false);
  const stars = useGame((s) => s.stars);
  const looks = useMemo(() => worldFriends(stars), [stars]);
  const [saved, setSaved] = useState<Brick[] | null>(null);
  const [round, setRound] = useState(0);
  const [places, setPlaces] = useState<Node[]>([]);
  const [cars, setCars] = useState<Car[]>([]);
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
  // Everything won in Build with Torki can be put down here in one touch.
  const gifts = useMemo(() => GUIDED.filter((g) => stars[starOf(g)]).map((g) => toModel(piecesIn(g))), [stars]);
  const built = useRef<Brick[]>([]);

  // The land as it is now: its own ground plus what the child raised, painted or flooded.
  const now = useMemo(() => {
    const fixed = [...land.land, ...groundLand(ground, land.land)];
    return { ...land, land: fixed, water: groundWater(ground, land.land, land.water), paint: groundPaint(ground, land.land) };
  }, [land, ground]);
  const live = useRef(now);
  live.current = now;
  const painted = useRef(ground);
  painted.current = ground;

  useEffect(() => {
    Promise.all([read(land), storage.get(groundKeyOf(land)), storage.get(nightKeyOf(land))])
      .catch(() => [[] as Brick[], null, null] as const)
      .then(([bricks, rawGround, rawNight]) => {
        const g = rawGround ? (JSON.parse(rawGround) as Ground) : startGround(land.id);
        built.current = bricks;
        setGround(g);
        setNight(rawNight === '1');
        setSaved(bricks);
        setPlaces(friendStarts({ ...land, land: [...land.land, ...groundLand(g, land.land)], water: groundWater(g, land.land, land.water) }, bricks, looks.length));
      });
    // The friends are placed once, when the world opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [land]);

  // Now and then one friend takes a hop, and the cars drive wherever the child has painted a road. If the ground under someone was taken away, he comes down first.
  useEffect(() => {
    if (!saved) return;
    let turn = 0;
    const beat = setInterval(() => {
      setCars((before) => {
        const road = roadSpots(painted.current, land.land, standsOn(built.current));
        const many = carsFor(road);
        if (many === 0) return before.length ? [] : before;
        const next: Car[] = [];
        for (let i = 0; i < many; i++) {
          const others = [...next, ...before.slice(i + 1, many), ...friends.current];
          const car = drive(road, before[i] ?? null, others, Math.random());
          if (car) next.push(car);
        }
        return next;
      });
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
    }, BEAT_MS);
    return () => clearInterval(beat);
  }, [saved, land]);

  const friends = useRef(places);
  friends.current = places;
  const people = useMemo(() => places.map((at, i) => ({ id: `f${i}`, ...looks[i], small: i > 0, moves: true, ...at })), [places, looks]);
  const actors = useMemo(() => [...people, ...cars.map(({ x, y, layer }, i) => ({ id: `car${i}`, kind: 'car' as const, tint: CAR_TINTS[i], moves: true, pace: BEAT_MS, x, y, layer }))], [people, cars]);

  const extras = useMemo(
    () => [
      {
        id: 'ground',
        icon: 'brush' as const,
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
          const busy = standsOn(built.current);
          setGround((g) => {
            const next = brushed(g, cells, brush, busy);
            if (next !== g) void storage.set(groundKeyOf(land), JSON.stringify(next));
            return next;
          });
        },
      },
      {
        id: 'friends',
        icon: 'group' as const,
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

  const erase = () => {
    void storage.set(keyOf(land), '[]');
    void storage.set(groundKeyOf(land), JSON.stringify(startGround(land.id)));
    built.current = [];
    setGround(startGround(land.id));
    setSaved([]);
    setRound(round + 1);
    setErasing(false);
  };
  const newIdea = () => setIdea((before) => ((before ?? Math.floor(Math.random() * ideas.length)) + 1) % ideas.length);

  return (
    <Screen
      stage
      header={
        <Header
          title={t(`game.world.lands.${land.id}`) as string}
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          right={
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <IconButton icon="bulb" label={t('game.world.idea')} onPress={newIdea} testID="world-idea" />
              <IconButton
                icon={night ? 'sun' : 'moon'}
                label={t(night ? 'game.world.day' : 'game.world.night')}
                onPress={() => {
                  void storage.set(nightKeyOf(land), night ? '0' : '1');
                  setNight(!night);
                }}
                testID="world-night"
              />
              <IconButton icon="trash" label={t('game.b3d.clear')} onPress={() => setErasing(true)} testID="free-clear" />
            </View>
          }
        />
      }>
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
          shelf={{ models: [...gifts, ...models], gifts: gifts.length, room: SHELF_ROOM, onSave: (m) => shelve([...models, m]), onRemove: (i) => shelve(models.filter((_, k) => k !== i - gifts.length)) }}
          actors={actors}
          blocked={people}
          onChange={(bricks) => {
            built.current = bricks;
            void storage.set(keyOf(land), JSON.stringify(bricks));
          }}
        />
      ) : null}
      <Sheet visible={idea !== null} title={t('game.world.ideaTitle') as string} onClose={() => setIdea(null)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Torki size={92} pose="point" />
          <Txt variant="title" style={{ flex: 1 }} testID="world-idea-text">
            {idea === null ? '' : ideas[idea]}
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          <Button label={t('game.hear')} icon="speaker" tone="card" onPress={() => idea !== null && speak(ideas[idea], language)} testID="world-idea-hear" />
          <Button label={t('game.world.ideaNext')} icon="bulb" tone="warn" onPress={newIdea} testID="world-idea-next" />
        </View>
      </Sheet>
      <Sheet visible={erasing} title={t('game.world.eraseTitle') as string} body={t('game.world.eraseBody') as string} confirmLabel={t('game.world.eraseYes') as string} confirmTone="stop" onClose={() => setErasing(false)} onConfirm={erase} />
    </Screen>
  );
}
