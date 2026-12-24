import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { BrickView, Button, Chunky, color, IconButton, Screen, space, Torki, Txt } from '@/design';
import { makeRounds, starsFor } from '@/game/engine';
import { getIsland, getLevel, HANDS_CARDS, modelBricks, WEEKLY } from '@/game/levels';
import { useGame } from '@/game/progress';
import { hurray } from '@/game/hurray';
import { Build3DGame } from '@/game/ui/Build3DGame';
import { ChoiceGame } from '@/game/ui/ChoiceGame';
import { clock } from '@/game/ui/format';
import { Stars } from '@/game/ui/Stars';
import { useT } from '@/i18n';

const FLASH_MS = { 1: 5000, 2: 4000, 3: 3000 } as const;

export default function Play() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // A new level is a fresh screen, even when the route component is reused.
  return <PlayLevel key={String(id)} id={String(id)} />;
}

function PlayLevel({ id }: { id: string }) {
  const { t } = useT();
  const level = id === WEEKLY.id ? WEEKLY : getLevel(String(id));
  const island = level ? getIsland(level.island) : undefined;
  const win = useGame((s) => s.win);
  const best = useGame((s) => (level ? s.bestMs[level.id] : undefined));
  const [result, setResult] = useState<{ stars: number; ms?: number } | null>(null);
  const [attempt, setAttempt] = useState(0);

  const model = useMemo(() => (level?.model ? modelBricks(level.model) : []), [level]);
  const rounds = useMemo(() => (level ? makeRounds(level.kind, level.tier, level.id) : []), [level]);

  if (!level) {
    return (
      <Screen>
        <Button label={t('game.win.map')} onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const weekly = level.id === WEEKLY.id;
  const isBuild = level.kind === 'copy' || level.kind === 'flash';
  const finish = (mistakes: number, ms?: number) => {
    const stars = starsFor(mistakes);
    win(level.id, stars, isBuild ? ms : undefined);
    hurray();
    setResult({ stars, ms: isBuild ? ms : undefined });
  };
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const nextLevel = island?.levels.find((l) => l.n === level.n + 1);
  const piece = island?.build[level.n - 1];
  const thing = island ? (t(`game.builds.${island.id}`) as string) : '';
  const practice = level.island === 'practice';
  const hands = !weekly && !practice && level.n % 3 === 0 ? HANDS_CARDS[(level.n / 3 - 1) % HANDS_CARDS.length] : null;

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <IconButton icon="close" label={t('common.close')} onPress={leave} testID="play-close" />
      <Txt variant="heading" style={{ flex: 1 }}>
        {weekly ? t('game.weekly.title', { name: t(`challenges.${WEEKLY.model}`) }) : practice ? `${t('game.practiceTitle')}: ${t(`game.kinds.${level.kind}`)} ${level.tier}` : `${level.n}. ${t(`game.kinds.${level.kind}`)}`}
      </Txt>
    </View>
  );

  if (result) {
    return (
      <Screen header={header} contentStyle={{ alignItems: 'center', gap: space.lg }}>
        <Torki pose={result.stars === 3 ? 'dance' : result.stars === 2 ? 'cheer' : 'thumb'} size={150} />
        <Txt variant="display" center testID="win-title">
          {t('game.win.title')}
        </Txt>
        <Stars count={result.stars} size={52} />
        {result.ms ? (
          <Txt variant="heading" center>
            {t('game.win.time', { time: clock(result.ms) })}
            {best ? `  ·  ${t('game.win.best', { time: clock(best) })}` : ''}
          </Txt>
        ) : null}

        {piece && island ? (
          <Chunky tone="card" style={{ width: '100%', maxWidth: 420 }} faceStyle={{ padding: space.md, gap: space.xs }}>
            <Txt variant="label" center tint={color.inkSoft}>
              {t('game.win.piece', { thing })}
            </Txt>
            <View style={{ direction: 'ltr' }}>
              <BrickView
                items={island.build.slice(0, level.n).map((brick) => ({ brick, isNew: brick.id === piece.id }))}
                frame={island.build}
                height={200}
              />
            </View>
          </Chunky>
        ) : null}

        {weekly ? (
          <Txt center tint={color.inkSoft} style={{ maxWidth: 420 }}>
            {t('game.weekly.share')}
          </Txt>
        ) : null}

        {hands ? (
          <Chunky tone="warn" style={{ width: '100%', maxWidth: 420 }} faceStyle={{ padding: space.lg, gap: space.xs }}>
            <Txt variant="label">{t('game.hands.title')}</Txt>
            <Txt variant="bodyBold">{t(`game.hands.${hands}`)}</Txt>
            <Txt variant="small" tint={color.ink}>
              {t('game.hands.hint')}
            </Txt>
          </Chunky>
        ) : null}

        <View style={{ gap: space.md, width: '100%', maxWidth: 420 }}>
          {nextLevel ? (
            <Button
              label={t('game.win.next')}
              iconEnd="next"
              size="lg"
              stretch
              onPress={() => router.replace(`/play/${nextLevel.id}` as Href)}
              testID="win-next"
            />
          ) : null}
          <Button
            label={t('game.win.again')}
            icon="undo"
            tone="card"
            stretch
            onPress={() => {
              setResult(null);
              setAttempt(attempt + 1);
            }}
            testID="win-again"
          />
          <Button label={weekly || practice ? t('game.win.map') : t('game.win.island')} tone="quiet" stretch onPress={leave} testID="win-leave" />
        </View>
      </Screen>
    );
  }

  return (
    <Screen stage={isBuild} header={header}>
      {isBuild ? (
        <Build3DGame
          key={attempt}
          goal={model}
          hints={level.tier < 3}
          flashMs={level.kind === 'flash' ? FLASH_MS[level.tier] : undefined}
          onDone={finish}
        />
      ) : (
        <ChoiceGame key={attempt} rounds={rounds} aloud={level.kind === 'listen' || level.kind === 'where' || level.kind === 'word'} onDone={(m) => finish(m)} />
      )}
    </Screen>
  );
}
