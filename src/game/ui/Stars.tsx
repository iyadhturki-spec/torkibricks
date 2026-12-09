import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { color } from '@/design';

const STAR = 'M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z';

export function Stars({ count, size = 28 }: { count: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: size / 7, direction: 'ltr', justifyContent: 'center' }}>
      {[1, 2, 3].map((n) => (
        <Svg key={n} width={size} height={size} viewBox="0 0 24 24">
          <Path
            d={STAR}
            fill={n <= count ? color.warn : color.quiet}
            stroke={n <= count ? color.warnDeep : color.quietDeep}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        </Svg>
      ))}
    </View>
  );
}
