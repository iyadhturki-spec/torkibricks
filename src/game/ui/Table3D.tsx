import { View } from 'react-native';

import { radius } from '@/design';
import { useT } from '@/i18n';

import type { Table3DProps } from './Table3D.types';
import Table3DDom from './Table3DDom';

/**
 * Phones and tablets: the table runs in a web view (see Table3DDom), so it is the same table as in
 * the browser. Only the table: the buttons under it, the sounds and the saving belong to the app
 * itself, so the page scrolls normally under a finger that is not on the table.
 */
export function Table3D(props: Table3DProps) {
  const { language } = useT();
  const { height } = props;
  return (
    // The sky colour shows while the web view starts.
    <View style={{ height, borderRadius: radius.lg, overflow: 'hidden', direction: 'ltr', backgroundColor: '#D6ECFB' }}>
      <Table3DDom {...props} language={language} dom={{ style: { height, backgroundColor: 'transparent' }, scrollEnabled: false, bounces: false, showsVerticalScrollIndicator: false, showsHorizontalScrollIndicator: false }} />
    </View>
  );
}
