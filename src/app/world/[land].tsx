import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';

import { storage } from '@/data/storage';
import { fromLayers, type Brick } from '@/domain/challenges';
import { Button, color, Header, Screen, Txt } from '@/design';
import { useGame } from '@/game/progress';
import { KINDS } from '@/game/catalogue';
import { ALL_COLORS, ALL_SIZES, friendStarts, getLand, wander, worldFriends, type WorldLand } from '@/game/quests';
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

/** Builds are kept in plate heights. */
const keyOf = (land: WorldLand) => `world.v2.${land.id}`;
/** Where a build was kept before plates existed, in whole brick layers. */
const oldKeyOf = (land: WorldLand) => (land.id === 'meadow' ? 'free.v1' : `world.v1.${land.id}`);
const read = async (land: WorldLand): Promise<Brick[]> => {
  const now = await storage.get(keyOf(land));
  if (now) return JSON.parse(now) as Brick[];
  const old = await storage.get(oldKeyOf(land));
  return old ? fromLayers(JSON.parse(old) as Brick[]) : [];
};

/** One of the child's own lands: every colour, every size, no goal, and the friends who have moved in walk about on whatever is built. */
function World({ land }: { land: WorldLand }) {
  const { t } = useT();
  const stars = useGame((s) => s.stars);
  const looks = useMemo(() => worldFriends(stars), [stars]);
  const [saved, setSaved] = useState<Brick[] | null>(null);
  const [round, setRound] = useState(0);
  const [places, setPlaces] = useState<Node[]>([]);
  const built = useRef<Brick[]>([]);

  useEffect(() => {
    read(land)
      .catch(() => [] as Brick[])
      .then((bricks) => {
        built.current = bricks;
        setSaved(bricks);
        setPlaces(friendStarts(land, bricks, looks.length));
      });
    // The friends are placed once, when the world opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [land]);

  // Now and then one friend takes a hop. If the ground under someone was taken away, he comes down first.
  useEffect(() => {
    if (!saved) return;
    let turn = 0;
    const beat = setInterval(() => {
      setPlaces((now) => {
        if (now.length === 0) return now;
        const all = [...land.land, ...built.current];
        const floor = floorOf(land, built.current, []);
        const i = turn++ % now.length;
        return now.map((at, n) => {
          const here = floor(at.x, at.y, at.layer) ? at : { ...at, layer: heightAt(all, at.x, at.y) };
          return n === i ? wander(land, built.current, here, now.filter((_, k) => k !== n), Math.random()) : here;
        });
      });
    }, 700);
    return () => clearInterval(beat);
  }, [saved, land]);

  const actors = useMemo(() => places.map((at, i) => ({ id: `f${i}`, ...looks[i], small: i > 0, moves: true, ...at })), [places, looks]);

  return (
    <Screen header={<Header title={t(`game.world.lands.${land.id}`) as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <Txt variant="small" tint={color.inkSoft} center>
        {t('game.world.saved')}
      </Txt>
      {saved ? (
        <Builder3D
          key={round}
          scenery={land.scenery}
          colors={ALL_COLORS}
          sizes={ALL_SIZES}
          kinds={KINDS}
          initial={saved}
          fixed={land.land}
          water={land.water}
          actors={actors}
          blocked={actors}
          height={460}
          onChange={(bricks) => {
            built.current = bricks;
            void storage.set(keyOf(land), JSON.stringify(bricks));
          }}
        />
      ) : null}
      <Button
        label={t('game.b3d.clear')}
        icon="trash"
        tone="quiet"
        center
        onPress={() => {
          void storage.set(keyOf(land), '[]');
          built.current = [];
          setSaved([]);
          setRound(round + 1);
        }}
        testID="free-clear"
      />
    </Screen>
  );
}
