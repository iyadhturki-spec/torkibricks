import { View } from 'react-native';

import { useT } from '@/i18n';

import { useGame } from '../progress';
import type { Builder3DProps } from './Builder3D.types';
import Builder3DDom from './Builder3DDom';

/**
 * Phones and tablets: the 3D table runs in a web view (see Builder3DDom), so it is the same
 * table as in the browser. The browser itself uses Builder3D.web.tsx directly.
 */
export function Builder3D({ height = 380, ...props }: Builder3DProps) {
  const { language } = useT();
  const quiet = useGame((s) => s.quiet);
  return (
    // Room for the table and the controls under it; the web view then grows to fit its content.
    <View style={{ minHeight: height + 240 }}>
      <Builder3DDom {...props} height={height} language={language} quiet={quiet} dom={{ matchContents: true, style: { backgroundColor: 'transparent' } }} />
    </View>
  );
}
