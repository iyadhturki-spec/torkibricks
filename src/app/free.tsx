import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { storage } from '@/data/storage';
import type { Brick } from '@/domain/challenges';
import { Button, Header, Screen, type BrickColor } from '@/design';
import { Builder3D } from '@/game/ui/Builder3D';
import { useT } from '@/i18n';

const KEY = 'free.v1';
const COLORS: BrickColor[] = ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'white', 'black', 'brown'];
const SIZES: [number, number][] = [
  [1, 1],
  [1, 2],
  [1, 4],
  [2, 2],
  [2, 3],
  [2, 4],
  [2, 6],
];

/** A table of the child's own: build anything, and find it again next time. */
export default function FreeBuild() {
  const { t } = useT();
  const [saved, setSaved] = useState<Brick[] | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    storage
      .get(KEY)
      .then((raw) => setSaved(raw ? (JSON.parse(raw) as Brick[]) : []))
      .catch(() => setSaved([]));
  }, []);

  return (
    <Screen header={<Header title={t('game.b3d.free') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      {saved ? (
        <Builder3D
          key={round}
          colors={COLORS}
          sizes={SIZES}
          initial={saved}
          height={440}
          onChange={(bricks) => void storage.set(KEY, JSON.stringify(bricks))}
        />
      ) : null}
      <Button
        label={t('game.b3d.clear')}
        icon="trash"
        tone="quiet"
        center
        onPress={() => {
          void storage.remove(KEY);
          setSaved([]);
          setRound(round + 1);
        }}
        testID="free-clear"
      />
    </Screen>
  );
}
