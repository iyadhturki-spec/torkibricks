import { router } from 'expo-router';

import { Card, Header, Screen, Txt } from '@/design';
import { useT } from '@/i18n';

const PARTS = ['stays', 'none', 'child', 'photo', 'erase', 'made'] as const;

/** What the app does with a family's data, in plain words. Open to everyone, without the grown-ups question. */
export default function Privacy() {
  const { t } = useT();
  return (
    <Screen header={<Header title={t('game.privacy.title') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      {PARTS.map((part) => (
        <Card key={part}>
          <Txt variant="heading">{t(`game.privacy.${part}.title`)}</Txt>
          <Txt>{t(`game.privacy.${part}.body`)}</Txt>
        </Card>
      ))}
    </Screen>
  );
}
