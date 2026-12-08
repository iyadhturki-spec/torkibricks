import { View } from 'react-native';

import { Brickling, color, Txt } from '@/design';
import { useT } from '@/i18n';

export function Wordmark({ size = 'lg' }: { size?: 'sm' | 'lg' }) {
  const { t } = useT();
  const big = size === 'lg';
  return (
    <View style={{ alignItems: big ? 'center' : 'flex-start', gap: big ? 4 : 0 }}>
      {big ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, direction: 'ltr' }}>
          <View style={{ transform: [{ rotate: '-8deg' }] }}>
            <Brickling tint="yellow" size={84} />
          </View>
          <View style={{ marginBottom: 14 }}>
            <Brickling tint="blue" size={108} />
          </View>
          <View style={{ transform: [{ rotate: '8deg' }] }}>
            <Brickling tint="red" size={84} mood="calm" />
          </View>
        </View>
      ) : null}
      <Txt variant={big ? 'display' : 'heading'} center={big} accessibilityRole="header">
        {t('app.name')}
      </Txt>
      {big ? (
        <Txt center tint={color.inkSoft} variant="heading" style={{ fontSize: 19 }}>
          {t('app.tagline')}
        </Txt>
      ) : null}
    </View>
  );
}
