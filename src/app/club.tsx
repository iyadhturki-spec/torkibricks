import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, color, Screen, space, Txt } from '@/design';
import { Wordmark } from '@/features/Wordmark';
import { useT } from '@/i18n';
import { useApp } from '@/state';

export default function Welcome() {
  const { t, language } = useT();
  const setLanguage = useApp((s) => s.setLanguage);
  const unlocked = useApp((s) => s.unlocked);

  return (
    <Screen contentStyle={{ justifyContent: 'center', alignItems: 'center', gap: space.xxl, paddingVertical: space.xxl }}>
      <Wordmark />
      <View style={{ alignItems: 'center', gap: space.md, alignSelf: 'center', maxWidth: 420, width: '100%' }}>
        <Button
          label={t('welcome.grownUp')}
          icon="lock"
          size="lg"
          stretch
          onPress={() => router.push(unlocked ? '/home' : '/lock')}
          testID="welcome-grownup"
        />
        <Txt center tint={color.inkSoft} variant="small">
          {t('welcome.grownUpHint')}
        </Txt>
      </View>
      <Button
        label={t('welcome.language')}
        icon="globe"
        center
        tone="card"
        onPress={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
        testID="welcome-language"
      />
      <Txt center tint={color.inkFaint} variant="small" style={{ maxWidth: 360 }}>
        {t('welcome.footer')}
      </Txt>
    </Screen>
  );
}
