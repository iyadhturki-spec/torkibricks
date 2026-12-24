import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { BrickView, Button, Chunky, Header, Screen, space, tone, Txt } from '@/design';
import { getIsland } from '@/game/levels';
import { doneOnIsland, isOpen, useGame } from '@/game/progress';
import { StepTile } from '@/game/ui/StepTile';
import { useT } from '@/i18n';

export default function Island() {
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const island = getIsland(String(id));
  const stars = useGame((s) => s.stars);
  const done = island ? doneOnIsland(stars, island.id) : 0;
  // Time-lapse of the big build: bricks appear one by one.
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => {
    if (shown === null) return;
    if (shown >= done) {
      const end = setTimeout(() => setShown(null), 900);
      return () => clearTimeout(end);
    }
    const step = setTimeout(() => setShown(shown + 1), 380);
    return () => clearTimeout(step);
  }, [shown, done]);

  if (!island || island.soon) {
    return (
      <Screen header={<Header title="" onBack={() => router.replace('/')} />}>
        <Txt>{t('game.soon')}</Txt>
      </Screen>
    );
  }

  const total = island.levels.length;
  const visible = shown ?? done;
  const thing = t(`game.builds.${island.id}`) as string;
  const tint = tone[island.tone];

  return (
    <Screen header={<Header title={t(`game.islands.${island.id}`) as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <Chunky tone={island.tone} depth="lg" round="xl" faceStyle={{ padding: space.lg, gap: space.sm }}>
        <Txt variant="heading" tint={tint.onFace} center>
          {done >= total ? t('game.buildDone', { thing }) : t('game.buildTitle', { thing })}
        </Txt>
        <View style={{ backgroundColor: tint.tint, borderRadius: 22, padding: space.sm, direction: 'ltr' }}>
          <BrickView
            items={island.build.map((brick, i) => ({ brick, isNew: shown !== null && i === visible - 1, ghost: i >= visible }))}
            dimOld={false}
            height={260}
          />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm }}>
          <Txt variant="bodyBold" tint={tint.onFace}>
            {t('game.piecesOf', { done, total })}
          </Txt>
          {done >= 2 ? <Button label={t('game.replay')} icon="play" tone="card" onPress={() => setShown(0)} testID="island-replay" /> : null}
        </View>
      </Chunky>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, justifyContent: 'center' }}>
        {island.levels.map((level) => {
          return <StepTile key={level.id} n={level.n} label={t(`game.kinds.${level.kind}`) as string} open={isOpen(stars, level.id)} won={stars[level.id] ?? 0} face={island.tone} onPress={() => router.push(`/play/${level.id}` as Href)} testID={`level-${level.n}`} basis={104} />;
        })}
      </View>
    </Screen>
  );
}
