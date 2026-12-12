import { useMemo } from 'react';
import Svg, { Ellipse, G, Polygon, Rect } from 'react-native-svg';

import { topOf, type Brick } from '@/domain/challenges';
import { bounds, drawOrder, HEIGHT, openStuds, project, UNIT } from '@/domain/iso';

import { brick as brickColors, color } from '../tokens';

export interface BrickViewProps {
  items: { brick: Brick; isNew: boolean; ghost?: boolean }[];
  /** Fade bricks placed in earlier steps so the new ones stand out. */
  dimOld?: boolean;
  width?: number | `${number}%`;
  height?: number;
  /** Use a fixed frame (e.g. the whole model's bounds) so the picture does not jump between steps. */
  frame?: Brick[];
  /** Draw at a shared scale: a box (in drawing units) centred on the model, so sizes can be compared. */
  scaleBox?: { width: number; height: number };
}

function mix(hex: string, toward: string, amount: number): string {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(toward.slice(1), 16);
  const ch = (shift: number) => {
    const x = (a >> shift) & 255;
    const y = (b >> shift) & 255;
    return Math.round(x + (y - x) * amount);
  };
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

const pts = (points: { x: number; y: number }[]) => points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

const STUD_RX = UNIT * 0.37;
const STUD_RY = UNIT * 0.21;
const STUD_H = UNIT * 0.22;

/** Draws a brick model in isometric view, entirely from data. No image files needed. */
export function BrickView({ items, dimOld = true, width = '100%', height = 240, frame, scaleBox }: BrickViewProps) {
  const ordered = useMemo(() => drawOrder(items), [items]);
  const all = useMemo(() => items.map((i) => i.brick), [items]);
  const box = useMemo(() => {
    const own = bounds(frame ?? all);
    if (!scaleBox) return own;
    const width = Math.max(own.width, scaleBox.width);
    const height = Math.max(own.height, scaleBox.height);
    return { minX: own.minX - (width - own.width) / 2, minY: own.minY - (height - own.height) / 2, width, height };
  }, [frame, all, scaleBox]);
  const anyNew = items.some((i) => i.isNew);

  return (
    <Svg
      width={width}
      height={height}
      viewBox={`${box.minX} ${box.minY} ${box.width} ${box.height}`}
      preserveAspectRatio="xMidYMid meet">
      {ordered.map(({ brick: b, isNew, ghost }) => {
        const faded = ghost || (dimOld && anyNew && !isNew);
        const base = brickColors[b.color];
        const tintOf = (hex: string) => (ghost ? mix(color.paperDeep, hex, 0.06) : faded ? mix(hex, color.paper, 0.62) : hex);
        const top = tintOf(base.top);
        const left = tintOf(base.side);
        const right = tintOf(base.dark);
        const stud = tintOf(base.stud);
        const zt = topOf(b);
        const A = project(b.x, b.y, zt);
        const B = project(b.x + b.w, b.y, zt);
        const C = project(b.x + b.w, b.y + b.d, zt);
        const D = project(b.x, b.y + b.d, zt);
        const Bb = project(b.x + b.w, b.y, b.z);
        const Cb = project(b.x + b.w, b.y + b.d, b.z);
        const Db = project(b.x, b.y + b.d, b.z);
        const outline = ghost ? { stroke: color.inkFaint, strokeWidth: 1.2, strokeDasharray: '4 3', strokeLinejoin: 'round' as const } : isNew && dimOld ? { stroke: color.ink, strokeWidth: 1.4, strokeLinejoin: 'round' as const } : {};
        return (
          <G key={b.id}>
            <Polygon points={pts([D, C, Cb, Db])} fill={left} {...outline} />
            <Polygon points={pts([C, B, Bb, Cb])} fill={right} {...outline} />
            <Polygon points={pts([A, B, C, D])} fill={top} {...outline} />
            {openStuds(b, all).map(([sx, sy]) => {
              const c = project(sx + 0.5, sy + 0.5, zt);
              return (
                <G key={`${sx}-${sy}`}>
                  <Ellipse cx={c.x} cy={c.y} rx={STUD_RX} ry={STUD_RY} fill={left} />
                  <Rect x={c.x - STUD_RX} y={c.y - STUD_H} width={STUD_RX * 2} height={STUD_H} fill={left} />
                  <Ellipse cx={c.x} cy={c.y - STUD_H} rx={STUD_RX} ry={STUD_RY} fill={stud} />
                </G>
              );
            })}
          </G>
        );
      })}
    </Svg>
  );
}
