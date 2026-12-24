import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { BrickView, Button, Chunky, color, Header, Screen, space, Torki, Txt } from '@/design';
import { type Brick, bricksUpTo, getChallenge, type Part, partsList } from '@/domain/challenges';
import { useGame } from '@/game/progress';
import { hurray } from '@/game/hurray';
import { click } from '@/game/sound';
import { Stars } from '@/game/ui/Stars';
import { useT } from '@/i18n';

/** One kind of brick with how many are needed: "2 ×" and a small drawing, so no reading is required. */
function PartChip({ part }: { part: Part }) {
  const brick: Brick = { id: 'part', x: 0, y: 0, z: 0, w: part.b, d: part.a, color: part.color };
  return (
    <View style={{ alignItems: 'center', width: 104, backgroundColor: color.paper, borderRadius: 18, padding: space.xs }}>
      <View style={{ width: 96, direction: 'ltr' }}>
        <BrickView items={[{ brick, isNew: false }]} dimOld={false} height={56} scaleBox={{ width: 6, height: 3 }} />
      </View>
      <Txt variant="bodyBold" style={{ direction: 'ltr' }}>
        {part.count} × {part.a}×{part.b}
      </Txt>
    </View>
  );
}

function Parts({ parts }: { parts: Part[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center', direction: 'ltr' }}>
      {parts.map((p) => (
        <PartChip key={`${p.color}-${p.a}-${p.b}`} part={p} />
      ))}
    </View>
  );
}

export default function RealBuild() {
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const model = getChallenge(String(id));
  const win = useGame((s) => s.win);
  /** -1 = the parts list, then one screen per step, then the finish. */
  const [step, setStep] = useState(-1);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/real'));

  if (!model) {
    return (
      <Screen header={<Header title="" onBack={leave} />}>
        <Button label={t('game.win.map')} onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const total = model.steps.length;
  const header = <Header title={t(`challenges.${model.id}`) as string} onBack={leave} />;

  if (step === -1) {
    return (
      <Screen header={header} contentStyle={{ gap: space.lg }}>
        <Chunky tone="card" faceStyle={{ padding: space.md, direction: 'ltr' }}>
          <BrickView items={model.bricks.map((brick) => ({ brick, isNew: false }))} dimOld={false} height={220} />
        </Chunky>
        <Txt variant="title" center>
          {t('game.real.need')}: {t('game.real.bricks', { count: model.bricks.length })}
        </Txt>
        <Parts parts={partsList(model.bricks)} />
        <Txt tint={color.inkSoft} center>
          {t('game.real.swap')}
        </Txt>
        <Button label={t('game.real.start')} iconEnd="next" size="lg" center onPress={() => setStep(0)} testID="real-start" />
      </Screen>
    );
  }

  if (step >= total) {
    return (
      <Screen header={header} contentStyle={{ alignItems: 'center', gap: space.lg }}>
        <Torki pose="dance" size={150} />
        <Txt variant="display" center testID="real-done">
          {t('game.real.bravo')}
        </Txt>
        <Stars count={3} size={48} />
        <Chunky tone="warn" style={{ width: '100%', maxWidth: 460 }} faceStyle={{ padding: space.lg, gap: space.xs }}>
          <Txt variant="label">{t('game.real.ideaTitle')}</Txt>
          <Txt variant="bodyBold">{t(`game.real.ideas.${model.level}`)}</Txt>
        </Chunky>
        <Button label={t('game.real.again')} iconEnd="next" size="lg" onPress={leave} testID="real-again" />
      </Screen>
    );
  }

  const shown = bricksUpTo(model, step);
  const adding = shown.filter((i) => i.isNew).map((i) => i.brick);
  const last = step === total - 1;
  return (
    <Screen header={header} contentStyle={{ gap: space.md }}>
      <Txt variant="heading" center testID="real-step">
        {last ? t('game.real.last') : t('game.real.step', { n: step + 1, total })}
      </Txt>
      <Chunky tone="card" faceStyle={{ padding: space.md, direction: 'ltr' }}>
        <BrickView items={shown} frame={model.bricks} height={300} />
      </Chunky>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.md, flexWrap: 'wrap' }}>
        <Txt variant="title">{t('game.real.find')}</Txt>
        <Parts parts={partsList(adding)} />
      </View>
      <View style={{ flexDirection: 'row', gap: space.md, justifyContent: 'center' }}>
        <Button label={t('game.real.back')} tone="card" size="lg" onPress={() => setStep(step - 1)} testID="real-back" />
        <Button
          label={last ? t('game.real.done') : t('game.real.next')}
          iconEnd="next"
          size="lg"
          onPress={() => {
            if (last) {
              win(`real-${model.id}`, 3);
              hurray();
            } else click();
            setStep(step + 1);
          }}
          testID="real-next"
        />
      </View>
    </Screen>
  );
}
