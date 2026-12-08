import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import type { AvatarColor, Mood } from '@/domain/types';

import { avatarBrick, brick, color } from '../tokens';

export interface BricklingProps {
  tint: AvatarColor;
  size?: number;
  mood?: Mood | 'happy';
  /** Dim the character, for "not picked" states. */
  faded?: boolean;
}

const MOUTH: Record<NonNullable<BricklingProps['mood']>, string> = {
  happy: 'M38 70 Q50 83 62 70',
  calm: 'M40 71 Q50 80 60 71',
  okay: 'M42 74 H58',
  wobbly: 'M37 75 q4.5 -6 9 0 t9 0 t9 0',
};

/**
 * A Brickling: the app's own character, a little two-stud brick with a face. Each builder
 * picks one as their avatar, so no photos of children are ever needed.
 */
export function Brickling({ tint, size = 72, mood = 'happy', faded }: BricklingProps) {
  const c = brick[avatarBrick[tint]];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" opacity={faded ? 0.35 : 1}>
      {/* studs */}
      <Rect x="20" y="13" width="24" height="22" rx="7" fill={c.dark} />
      <Rect x="20" y="10" width="24" height="20" rx="7" fill={c.stud} />
      <Rect x="56" y="13" width="24" height="22" rx="7" fill={c.dark} />
      <Rect x="56" y="10" width="24" height="20" rx="7" fill={c.stud} />
      {/* body with its lip */}
      <Rect x="8" y="30" width="84" height="64" rx="18" fill={c.dark} />
      <Rect x="8" y="24" width="84" height="62" rx="18" fill={c.top} />
      {/* cheeks */}
      <Circle cx="24" cy="68" r="6" fill={c.stud} />
      <Circle cx="76" cy="68" r="6" fill={c.stud} />
      {/* eyes */}
      <Ellipse cx="36" cy="53" rx="9" ry="10" fill={color.white} />
      <Ellipse cx="64" cy="53" rx="9" ry="10" fill={color.white} />
      <Circle cx="37.5" cy="55" r="5" fill={color.ink} />
      <Circle cx="62.5" cy="55" r="5" fill={color.ink} />
      <Circle cx="39.3" cy="53" r="1.7" fill={color.white} />
      <Circle cx="64.3" cy="53" r="1.7" fill={color.white} />
      <Path d={MOUTH[mood]} stroke={color.ink} strokeWidth="4.5" strokeLinecap="round" fill="none" />
    </Svg>
  );
}
