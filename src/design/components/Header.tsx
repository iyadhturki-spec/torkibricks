import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { useT } from '@/i18n';

import { space } from '../tokens';
import { IconButton } from './Button';
import { Txt } from './Txt';

export function Header({ title, onBack, right, back = true }: { title?: string; onBack?: () => void; right?: ReactNode; back?: boolean }) {
  const { t } = useT();
  // Beside a row of buttons on a small phone, a smaller title still shows the whole name.
  const small = useWindowDimensions().width < 400 && !!right;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 }}>
      {back ? (
        <IconButton
          icon="back"
          testID="header-back"
          label={t('common.back')}
          onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/home')))}
        />
      ) : null}
      <View style={{ flex: 1 }}>
        {title ? (
          <Txt variant={small ? 'heading' : 'title'} numberOfLines={1} accessibilityRole="header">
            {title}
          </Txt>
        ) : null}
      </View>
      {right}
    </View>
  );
}
