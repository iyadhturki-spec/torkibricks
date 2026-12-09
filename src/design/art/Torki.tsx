import { Image } from 'react-native';

import { TORKI_PNG, TORKI_RATIO } from './torkiImage';

/** Turki, the mascot of the Torki family of apps. `size` is his height. */
export function Torki({ size = 72 }: { size?: number }) {
  return <Image source={{ uri: TORKI_PNG }} style={{ width: size * TORKI_RATIO, height: size }} resizeMode="contain" accessibilityIgnoresInvertColors />;
}
