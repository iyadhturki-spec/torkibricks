/**
 * Isometric projection and draw order for brick models. Pure functions, so they can be
 * tested without rendering.
 */
import { BRICK, hasStuds, topOf, type Brick } from './challenges';

export const UNIT = 20;
/** A brick is 1.2 studs tall, as real bricks are (9.6 mm tall on an 8 mm stud grid). */
export const HEIGHT = UNIT * 1.2;
const ACROSS_X = 0.96;
const ACROSS_Y = 0.2;
const DEPTH_X = 0.52;
const DEPTH_Y = 0.46;

export interface Point {
  x: number;
  y: number;
}

/**
 * Where a point of the model lands on the picture. The long side of a model (x) runs almost
 * straight across, the way building instructions show it, and the depth (y) comes toward the
 * viewer at a slant, so the front of a model reads clearly and the top studs still show.
 */
/** `z` is in plates, like every height. */
export function project(x: number, y: number, z: number): Point {
  return { x: x * UNIT * ACROSS_X - y * UNIT * DEPTH_X, y: x * UNIT * ACROSS_Y + y * UNIT * DEPTH_Y - (z / BRICK) * HEIGHT };
}

/** True when `a` is fully behind or below `b` along some axis, so `a` must be drawn first. */
function isBehind(a: Brick, b: Brick): boolean {
  return a.x + a.w <= b.x || a.y + a.d <= b.y || topOf(a) <= b.z;
}

/**
 * Painter's order: back to front, bottom to top. A simple sort key is not enough for walls
 * that wrap around each other, so this resolves pairwise "behind" relations instead.
 */
export function drawOrder<T extends { brick: Brick }>(items: T[]): T[] {
  const n = items.length;
  const mustPrecede: number[][] = items.map(() => []);
  const blockers = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const a = items[i].brick;
      const b = items[j].brick;
      if (isBehind(a, b) && !isBehind(b, a)) {
        mustPrecede[i].push(j);
        blockers[j]++;
      }
    }
  }
  const key = (b: Brick) => b.z * 1000 + b.x + b.y;
  const done = new Array<boolean>(n).fill(false);
  const out: T[] = [];
  while (out.length < n) {
    let pick = -1;
    for (let i = 0; i < n; i++) {
      if (done[i] || blockers[i] > 0) continue;
      if (pick < 0 || key(items[i].brick) < key(items[pick].brick)) pick = i;
    }
    if (pick < 0) {
      // A cycle (not possible with stacked grid bricks, but never loop forever).
      for (let i = 0; i < n; i++) {
        if (!done[i] && (pick < 0 || key(items[i].brick) < key(items[pick].brick))) pick = i;
      }
    }
    done[pick] = true;
    out.push(items[pick]);
    for (const j of mustPrecede[pick]) blockers[j]--;
  }
  return out;
}

export interface Bounds {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

export function bounds(bricks: Brick[], pad = UNIT * 0.6): Bounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const b of bricks) {
    for (const [x, y] of [
      [b.x, b.y],
      [b.x + b.w, b.y],
      [b.x, b.y + b.d],
      [b.x + b.w, b.y + b.d],
    ]) {
      for (const z of [b.z, topOf(b) + 0.75]) {
        const p = project(x, y, z);
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y);
      }
    }
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, width: 1, height: 1 };
  return { minX: minX - pad, minY: minY - pad, width: maxX - minX + pad * 2, height: maxY - minY + pad * 2 };
}

/** Stud cells of a brick that are not covered by a brick on the layer above. */
export function openStuds(brick: Brick, all: Brick[]): [number, number][] {
  const out: [number, number][] = [];
  if (!hasStuds(brick)) return out;
  for (let i = 0; i < brick.w; i++) {
    for (let j = 0; j < brick.d; j++) {
      const cx = brick.x + i;
      const cy = brick.y + j;
      const covered = all.some(
        (o) => o.z === topOf(brick) && cx >= o.x && cx < o.x + o.w && cy >= o.y && cy < o.y + o.d,
      );
      if (!covered) out.push([cx, cy]);
    }
  }
  return out;
}
