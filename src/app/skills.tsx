import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, Chunky, color, Header, Screen, space, Txt } from '@/design';
import { skillSummary, useGame } from '@/game/progress';
import { useT } from '@/i18n';

/** For grown-ups: what each game trains, in plain words. Never a required step. */
export default function Skills() {
  const { t } = useT();
  const stars = useGame((s) => s.stars);
  const reset = useGame((s) => s.reset);

  return (
    <Screen header={<Header title={t('game.grownUps') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <Txt variant="heading">{t('game.skills.title')}</Txt>
      <Txt tint={color.inkSoft}>{t('game.skills.intro')}</Txt>
      {skillSummary(stars).map(({ skill, won, total }) => (
        <Chunky key={skill} tone="card" faceStyle={{ padding: space.lg, gap: space.xs }}>
          <Txt variant="bodyBold">{t(`game.skills.names.${skill}`)}</Txt>
          <Txt variant="small" tint={color.inkSoft}>
            {t(`game.skills.about.${skill}`)}
          </Txt>
          <View style={{ height: 14, borderRadius: 7, backgroundColor: color.quiet, overflow: 'hidden', marginTop: space.xs }}>
            <View style={{ width: `${total ? (won / total) * 100 : 0}%`, height: '100%', backgroundColor: color.go, borderRadius: 7 }} />
          </View>
          <Txt variant="small" tint={color.inkSoft}>
            {t('game.skills.won', { won, total })}
          </Txt>
        </Chunky>
      ))}
      <Button label={t('game.skills.reset')} icon="trash" tone="quiet" center onPress={reset} testID="skills-reset" />
    </Screen>
  );
}
