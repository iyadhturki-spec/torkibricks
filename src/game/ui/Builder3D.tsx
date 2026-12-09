import { View } from 'react-native';

import { Brickling, color, space, Txt } from '@/design';
import { useT } from '@/i18n';

import type { Builder3DProps } from './Builder3D.types';

/**
 * Phones and tablets draw the 3D table through expo-gl, which arrives with the first store
 * build. Until then this placeholder keeps the native app compiling; the browser version is
 * in Builder3D.web.tsx and shares the same scene and rules.
 */
export function Builder3D({ height = 360 }: Builder3DProps) {
  const { t } = useT();
  return (
    <View style={{ height, alignItems: 'center', justifyContent: 'center', gap: space.md }}>
      <Brickling tint="blue" size={72} mood="calm" />
      <Txt center tint={color.inkSoft}>
        {t('game.b3d.noView')}
      </Txt>
    </View>
  );
}
