import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { brick as brickColors, color, type BrickColor } from '@/design';
import type { Picture } from '@/game/pictures';
import { COLS } from '@/game/rain';

/** One stud-wide slice of a brick, seen from the front. Neighbours of the same brick join up. */
export function Slice({ size, tint, joinLeft, joinRight, stud, ghost }: { size: number; tint: BrickColor; joinLeft: boolean; joinRight: boolean; stud: boolean; ghost?: boolean }) {
  const c = brickColors[tint];
  const r = size * 0.2;
  return (
    <View style={{ width: size, height: size, opacity: ghost ? 0.28 : 1 }}>
      {stud ? (
        <View
          style={{
            position: 'absolute',
            top: -size * 0.16,
            left: size * 0.22,
            width: size * 0.56,
            height: size * 0.22,
            borderTopLeftRadius: size * 0.08,
            borderTopRightRadius: size * 0.08,
            backgroundColor: c.stud,
          }}
        />
      ) : null}
      <View
        style={{
          flex: 1,
          backgroundColor: c.side,
          borderTopLeftRadius: joinLeft ? 0 : r,
          borderBottomLeftRadius: joinLeft ? 0 : r,
          borderTopRightRadius: joinRight ? 0 : r,
          borderBottomRightRadius: joinRight ? 0 : r,
          marginLeft: joinLeft ? 0 : 1,
          marginRight: joinRight ? 0 : 1,
          marginTop: 1,
          overflow: 'hidden',
        }}>
        <View style={{ height: '78%', backgroundColor: c.top }}>
          <View style={{ height: '22%', marginTop: '10%', marginHorizontal: joinLeft && joinRight ? 0 : '12%', backgroundColor: c.stud, opacity: 0.55, borderRadius: 4 }} />
        </View>
      </View>
    </View>
  );
}

export function Glyph({ d }: { d: string }) {
  return (
    <Svg width={30} height={30} viewBox="0 0 24 24">
      <Path d={d} stroke={color.ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}


/** A small flat drawing of a whole picture. */
export function PictureThumb({ picture, cell = 10, dim = false }: { picture: Picture; cell?: number; dim?: boolean }) {
  return (
    <View style={{ width: cell * COLS, height: cell * picture.height, direction: 'ltr', opacity: dim ? 0.35 : 1 }}>
      {picture.slots.map((s, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: s.x * cell,
            top: (picture.height - 1 - s.y) * cell,
            width: s.w * cell - 1,
            height: cell - 1,
            borderRadius: cell * 0.22,
            backgroundColor: brickColors[s.color].top,
            borderBottomWidth: Math.max(1, cell * 0.16),
            borderBottomColor: brickColors[s.color].side,
          }}
        />
      ))}
    </View>
  );
}
