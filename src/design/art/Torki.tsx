import { Image } from 'react-native';

import { TORKI_PNG, TORKI_RATIO } from './torkiImage';
import { TORKI_POSES } from './torkiPoses';

export type TorkiPose = 'tablet' | keyof typeof TORKI_POSES;

/** Turki, the mascot of the Torki family of apps. `size` is his height. */
export function Torki({ size = 72, pose = 'tablet' }: { size?: number; pose?: TorkiPose }) {
  const look = pose === 'tablet' ? { uri: TORKI_PNG, ratio: TORKI_RATIO } : TORKI_POSES[pose];
  return <Image source={{ uri: look.uri }} style={{ width: size * look.ratio, height: size }} resizeMode="contain" accessibilityIgnoresInvertColors testID={`torki-${pose}`} />;
}
