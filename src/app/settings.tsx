import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chunky, color, Header, Screen, Sheet, space, Toggle, Txt } from '@/design';
import { Gate } from '@/features/gate';
import { useT } from '@/i18n';
import { useApp } from '@/state';

export default function Settings() {
  const { t, language } = useT();
  const wordHelp = useApp((s) => s.settings.wordHelp);
  const { setLanguage, setWordHelp, eraseEverything } = useApp.getState();
  const [erasing, setErasing] = useState(false);

  return (
    <Gate>
      <Screen header={<Header title={t('settings.title')} />}>
        <Card>
          <Txt variant="heading">{t('settings.language')}</Txt>
          <View style={{ flexDirection: 'row', gap: space.md }}>
            {(['en', 'ar'] as const).map((lng) => {
              const on = language === lng;
              return (
                <Chunky
                  key={lng}
                  tone={on ? 'ink' : 'quiet'}
                  depth="sm"
                  round="md"
                  onPress={() => setLanguage(lng)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  testID={`lang-${lng}`}
                  style={{ flex: 1 }}
                  faceStyle={{ minHeight: 52, alignItems: 'center', justifyContent: 'center' }}>
                  <Txt variant="bodyBold" tint={on ? color.white : color.ink}>
                    {lng === 'en' ? t('settings.english') : t('settings.arabic')}
                  </Txt>
                </Chunky>
              );
            })}
          </View>
          <Toggle label={t('setup.wordHelp')} value={wordHelp} onChange={setWordHelp} />
          <Button label={t('settings.changePin')} icon="lock" tone="card" onPress={() => router.push({ pathname: '/lock', params: { mode: 'change' } })} />
        </Card>

        <Card>
          <Txt variant="heading">{t('settings.privacyTitle')}</Txt>
          <Txt tint={color.inkSoft}>{t('settings.privacyBody')}</Txt>
        </Card>

        <Card>
          <Txt variant="heading">{t('settings.aboutTitle')}</Txt>
          <Txt tint={color.inkSoft}>{t('settings.aboutBody')}</Txt>
        </Card>

        <Card>
          <Txt variant="heading">{t('settings.eraseTitle')}</Txt>
          <Txt tint={color.inkSoft}>{t('settings.eraseBody')}</Txt>
          <Button label={t('settings.eraseTitle')} icon="trash" tone="stop" onPress={() => setErasing(true)} />
        </Card>

        <Sheet
          visible={erasing}
          title={t('settings.eraseTitle')}
          body={t('settings.eraseConfirm')}
          confirmLabel={t('common.delete')}
          confirmTone="stop"
          onClose={() => setErasing(false)}
          onConfirm={() => {
            setErasing(false);
            void eraseEverything();
          }}
        />
      </Screen>
    </Gate>
  );
}
