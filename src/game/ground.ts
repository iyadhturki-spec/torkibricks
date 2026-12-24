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

/** The ground a land starts with. The town has a round road already, so its cars drive from the first moment. */
export function startGround(landId: string): Ground {
  if (landId !== 'town') return NO_GROUND;
  const paint: Ground['paint'] = {};
  for (let x = 7; x <= 24; x++) for (let y = 7; y <= 24; y++) if (x < 9 || x > 22 || y < 9 || y > 22) paint[`${x},${y}`] = 'road';
  return { paint, high: {} };
}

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

export interface Car {
  x: number;
  y: number;
  layer: number;
  /** The way it is going. */
  dx: number;
  dy: number;
}

/** Every stud a car can drive on, with its height: painted road that nothing stands on. */
export function roadSpots(ground: Ground, land: Brick[], busy: (x: number, y: number) => boolean): Map<string, number> {
  const out = new Map<string, number>();
  for (const [k, kind] of Object.entries(ground.paint)) {
    if (kind !== 'road') continue;
    const s = spotOf(k);
    if (!busy(s.x, s.y)) out.set(k, heightAt(land, s.x, s.y) + (ground.high[k] ?? 0) * BRICK);
  }
  return out;
}

/** A car for every ten studs of road, three at most. */
export const carsFor = (road: Map<string, number>) => Math.min(3, Math.floor(road.size / 10));

/**
 * One car goes one stud on. It keeps straight while it can, sometimes takes a side street, turns
 * where the road ends, and waits when another car is in its way. A car whose road was built over
 * moves to a free piece of road. Null when no road is left for it. `pick` is a number from 0 up to 1.
 */
export function drive(road: Map<string, number>, car: Car | null, taken: Spot[], pick: number): Car | null {
  const full = new Set(taken.map(key));
  const here = car ? road.get(key(car)) : undefined;
  if (!car || here === undefined) {
    const free = [...road.keys()].filter((k) => !full.has(k));
    if (free.length === 0) return null;
    const k = free[Math.floor(pick * free.length)];
    return { ...spotOf(k), layer: road.get(k)!, dx: 0, dy: 1 };
  }
  // A car rolls up or down one brick at most.
  const onRoad = (dx: number, dy: number, far = 1) => {
    const h = road.get(key({ x: car.x + dx * far, y: car.y + dy * far }));
    return h !== undefined && Math.abs(h - here) <= BRICK * far;
  };
  const right = [-car.dy, car.dx];
  const left = [car.dy, -car.dx];
  const back = [-car.dx, -car.dy];
  const ahead = [car.dx, car.dy];
  const side = pick < 0.08 ? right : pick > 0.92 ? left : null;
  const ways = side && onRoad(side[0], side[1], 3) ? [side, ahead, right, left, back] : [ahead, right, left, back];
  const way = ways.find(([dx, dy]) => onRoad(dx, dy));
  if (!way) return { ...car, layer: here };
  const next = { x: car.x + way[0], y: car.y + way[1] };
  if (full.has(key(next))) return { ...car, layer: here };
  return { ...next, layer: road.get(key(next))!, dx: way[0], dy: way[1] };
}
