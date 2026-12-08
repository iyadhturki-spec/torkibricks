import Svg, { Path, Rect } from 'react-native-svg';

import type { Role } from '@/domain/types';

import { color } from '../tokens';

/** One glyph per job, drawn in the same thick line as the icon set. */
export function RoleIcon({ role, size = 40, tint = color.white }: { role: Role; size?: number; tint?: string }) {
  const s = { stroke: tint, strokeWidth: 3.4, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      {role === 'engineer' && (
        <>
          {/* the plan: a sheet with a folded corner and a tiny brick drawn on it */}
          <Path d="M12 7h17l8 8v24a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" {...s} />
          <Path d="M29 7v8h8" {...s} />
          <Path d="M17 22h12M17 29h7" {...s} />
        </>
      )}
      {role === 'supplier' && (
        <>
          {/* a tray holding two bricks */}
          <Path d="M5 26h38l-3.5 13h-31L5 26Z" {...s} />
          <Rect x="11" y="14" width="12" height="9" rx="2" {...s} />
          <Rect x="27" y="11" width="10" height="12" rx="2" {...s} />
        </>
      )}
      {role === 'builder' && (
        <>
          {/* two stacked bricks with studs */}
          <Rect x="7" y="27" width="34" height="13" rx="3" {...s} />
          <Rect x="13" y="14" width="22" height="13" rx="3" {...s} />
          <Path d="M19 14V9.5h10V14" {...s} />
        </>
      )}
      {role === 'leader' && (
        <Path d="M24 6.5l5.3 10.8 11.9 1.7-8.6 8.4 2 11.8L24 33.6l-10.6 5.6 2-11.8-8.6-8.4 11.9-1.7L24 6.5Z" {...s} />
      )}
    </Svg>
  );
}
