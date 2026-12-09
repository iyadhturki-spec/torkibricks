import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { BrickView, Button, Chunky, color, Header, Icon, Screen, space, tone, Txt } from '@/design';
import { getIsland } from '@/game/levels';
import { doneOnIsland, isOpen, useGame } from '@/game/progress';
import { Stars } from '@/game/ui/Stars';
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
          const won = stars[level.id] ?? 0;
          const open = isOpen(stars, level.id);
          const current = open && !won;
          return (
            <Chunky
              key={level.id}
              tone={!open ? 'quiet' : current ? island.tone : 'card'}
              depth="lg"
              onPress={open ? () => router.push(`/play/${level.id}` as Href) : undefined}
              testID={`level-${level.n}`}
              style={{ width: 132, minHeight: 132 }}
              faceStyle={{ padding: space.sm, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
              {open ? (
                <Txt variant="title" tint={current ? tint.onFace : color.ink} center>
                  {level.n}
                </Txt>
              ) : (
                <Icon name="lock" size={30} tint={color.inkFaint} />
              )}
              <Txt variant="label" tint={!open ? color.inkFaint : current ? tint.onFace : color.inkSoft} center>
                {t(`game.kinds.${level.kind}`)}
              </Txt>
              {won ? <Stars count={won} size={20} /> : <View style={{ height: 20 }} />}
            </Chunky>
          );
        })}
      </View>
    </Screen>
  );
}
