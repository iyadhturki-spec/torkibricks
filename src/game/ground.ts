/**
 * The ground of a child's own world: every stud of it can be painted (grass, sand, snow, road,
 * water) and raised or lowered by whole bricks. Rules only; the table draws what these give back.
 */
import { BRICK, type Brick } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

import { heightAt } from './story';

export type GroundKind = 'grass' | 'sand' | 'snow' | 'road' | 'water';
export type Brush = GroundKind | 'raise' | 'lower';
export const BRUSHES: Brush[] = ['grass', 'sand', 'snow', 'road', 'water', 'raise', 'lower'];
/** The highest a hill can be raised, in bricks. */
export const MAX_HIGH = 4;

export interface Ground {
  /** What each stud is painted with, by "x,y". Left out: the land as it came. */
  paint: Record<string, GroundKind>;
  /** How many bricks each stud is raised, by "x,y". Left out: not raised. */
  high: Record<string, number>;
}
export const NO_GROUND: Ground = { paint: {}, high: {} };

interface Spot {
  x: number;
  y: number;
}
const key = (s: Spot) => `${s.x},${s.y}`;
const spotOf = (k: string): Spot => {
  const [x, y] = k.split(',').map(Number);
  return { x, y };
};
export const GROUND_COLOR: Record<Exclude<GroundKind, 'water'>, BrickColor> = { grass: 'green', sand: 'sand', snow: 'white', road: 'grey' };

/** The studs a brush touches: a square of `wide` studs around the finger, kept on the table. */
export function brushCells(at: Spot, size: number, wide = 2): Spot[] {
  const x0 = Math.max(0, Math.min(size - wide, Math.floor(at.x) - Math.floor((wide - 1) / 2)));
  const y0 = Math.max(0, Math.min(size - wide, Math.floor(at.y) - Math.floor((wide - 1) / 2)));
  const out: Spot[] = [];
  for (let x = x0; x < x0 + wide; x++) for (let y = y0; y < y0 + wide; y++) out.push({ x, y });
  return out;
}

/**
 * The ground after one touch of a brush. Paint goes anywhere. Water, raising and lowering leave out
 * the studs where a built piece stands (`busy`), so nothing is ever flooded or lifted off its feet.
 * Gives back the same ground when nothing changed.
 */
export function brushed(ground: Ground, cells: Spot[], brush: Brush, busy: (x: number, y: number) => boolean): Ground {
  const paint = { ...ground.paint };
  const high = { ...ground.high };
  let changed = false;
  for (const c of cells) {
    const k = key(c);
    const h = high[k] ?? 0;
    if (brush === 'raise' || brush === 'lower') {
      if (busy(c.x, c.y)) continue;
      const next = Math.max(0, Math.min(MAX_HIGH, h + (brush === 'raise' ? 1 : -1)));
      if (next === h) continue;
      if (next === 0) delete high[k];
      else high[k] = next;
      // A hill cannot be made of water.
      if (paint[k] === 'water') delete paint[k];
      changed = true;
    } else if (brush === 'water') {
      if (busy(c.x, c.y) || h > 0 || paint[k] === 'water') continue;
      paint[k] = 'water';
      changed = true;
    } else if (paint[k] !== brush) {
      paint[k] = brush;
      changed = true;
    }
  }
  return changed ? { paint, high } : ground;
}

/** The raised ground as land blocks, one brick per step, standing on whatever land was there. */
export function groundLand(ground: Ground, land: Brick[]): Brick[] {
  const out: Brick[] = [];
  for (const [k, h] of Object.entries(ground.high)) {
    const { x, y } = spotOf(k);
    const base = heightAt(land, x, y);
    const kind = ground.paint[k];
    const color = kind && kind !== 'water' ? GROUND_COLOR[kind] : 'green';
    for (let i = 0; i < h; i++) out.push({ id: `land:g${k},${i}`, x, y, z: base + i * BRICK, w: 1, d: 1, color });
  }
  return out;
}

/** Where water is now: the land's own water unless it was painted over or raised, and every stud painted as water on open ground. */
export function groundWater(ground: Ground, land: Brick[], water: Spot[]): Spot[] {
  const out = water.filter((w) => !ground.high[key(w)] && (ground.paint[key(w)] ?? 'water') === 'water');
  const have = new Set(out.map(key));
  for (const [k, kind] of Object.entries(ground.paint)) {
    if (kind !== 'water' || have.has(k) || ground.high[k]) continue;
    const s = spotOf(k);
    if (heightAt(land, s.x, s.y) === 0) out.push(s);
  }
  return out;
}

/** The painted studs to draw flat on the ground (raised ones show their colour as blocks instead). */
export function groundPaint(ground: Ground, land: Brick[]): { x: number; y: number; layer: number; color: BrickColor }[] {
  const out: { x: number; y: number; layer: number; color: BrickColor }[] = [];
  for (const [k, kind] of Object.entries(ground.paint)) {
    if (kind === 'water' || ground.high[k]) continue;
    const s = spotOf(k);
    out.push({ ...s, layer: heightAt(land, s.x, s.y), color: GROUND_COLOR[kind] });
  }
  return out;
}

/** Places to stand around a spot, nearest first: where friends gather when they are called. */
export function gather(stand: (x: number, y: number) => number | null, at: Spot, size: number, count: number): { x: number; y: number; layer: number }[] {
  const out: { x: number; y: number; layer: number }[] = [];
  for (let ring = 0; out.length < count && ring < size; ring++) {
    for (let dx = -ring; dx <= ring && out.length < count; dx++) {
      for (let dy = -ring; dy <= ring && out.length < count; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        const x = Math.floor(at.x) + dx;
        const y = Math.floor(at.y) + dy;
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        const layer = stand(x, y);
        if (layer !== null) out.push({ x, y, layer });
      }
    }
  }
  return out;
}
