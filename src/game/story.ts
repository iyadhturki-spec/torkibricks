/**
 * Story mode. Each scene is a small place with one problem: Torki cannot reach his friend.
 * The child builds the way (a bridge, steps), and when a path exists Torki walks it.
 * Scenes are data; the rules below decide where Torki can walk.
 */
import type { Brick } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

import { PLATE } from './build3d';

export interface Spot {
  x: number;
  y: number;
}

export interface StoryScene {
  id: string;
  /** Land that is part of the place and cannot be moved. */
  land: Brick[];
  /** Cells of open water. Torki cannot walk there, but bricks can stand in it or span it. */
  water: Spot[];
  torki: Spot;
  friend: Spot;
  colors: BrickColor[];
  sizes: [number, number][];
}

const block = (id: string, x: number, y: number, z: number, w: number, d: number, color: BrickColor): Brick => ({ id: `land:${id}`, x, y, z, w, d, color });
const strip = (x0: number, x1: number): Spot[] => {
  const out: Spot[] = [];
  for (let x = x0; x <= x1; x++) for (let y = 0; y < PLATE; y++) out.push({ x, y });
  return out;
};

export const STORY: StoryScene[] = [
  {
    id: 'river',
    land: [block('r1', 0, 0, 0, 5, 12, 'green'), block('r2', 7, 0, 0, 5, 12, 'green')],
    water: strip(5, 6),
    torki: { x: 2, y: 6 },
    friend: { x: 9, y: 5 },
    colors: ['red', 'yellow', 'orange'],
    sizes: [
      [2, 2],
      [2, 4],
    ],
  },
  {
    // High ground sits on the far side of the table, so it never hides the building spot.
    id: 'cliff',
    land: [block('c1', 0, 0, 0, 5, 12, 'brown'), block('c2', 0, 0, 1, 5, 12, 'brown'), block('c3', 0, 0, 2, 5, 12, 'green')],
    water: [],
    torki: { x: 9, y: 6 },
    friend: { x: 2, y: 5 },
    colors: ['blue', 'purple', 'white'],
    sizes: [
      [1, 2],
      [2, 2],
      [2, 4],
    ],
  },
  {
    id: 'hill',
    land: [
      block('h1', 8, 0, 0, 4, 12, 'green'),
      block('h2', 0, 0, 0, 6, 12, 'green'),
      block('h3', 0, 0, 1, 3, 12, 'brown'),
      block('h4', 0, 0, 2, 3, 12, 'green'),
    ],
    water: strip(6, 7),
    torki: { x: 10, y: 6 },
    friend: { x: 1, y: 5 },
    colors: ['red', 'yellow', 'blue', 'white'],
    sizes: [
      [1, 2],
      [2, 2],
      [2, 4],
    ],
  },
];

export const getScene = (id: string) => STORY.find((s) => s.id === id);

/** How high one can stand on a cell: the top of the highest brick there, in layers. */
export function heightAt(bricks: Brick[], x: number, y: number): number {
  let h = 0;
  for (const b of bricks) {
    if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.d) h = Math.max(h, b.z + 1);
  }
  return h;
}

/**
 * The shortest way from Torki to his friend, hopping one cell at a time. He can climb or
 * drop one layer per hop and cannot stand in open water. Returns null when there is no way yet.
 */
export function findPath(scene: StoryScene, built: Brick[]): (Spot & { layer: number })[] | null {
  const all = [...scene.land, ...built];
  const wet = new Set(scene.water.map((s) => `${s.x},${s.y}`));
  const height: number[][] = [];
  for (let x = 0; x < PLATE; x++) {
    height.push([]);
    for (let y = 0; y < PLATE; y++) height[x].push(heightAt(all, x, y));
  }
  const ok = (x: number, y: number) => x >= 0 && y >= 0 && x < PLATE && y < PLATE && !(height[x][y] === 0 && wet.has(`${x},${y}`));
  const key = (s: Spot) => s.x * PLATE + s.y;
  const from = new Map<number, number>();
  const queue: Spot[] = [scene.torki];
  from.set(key(scene.torki), -1);
  while (queue.length > 0) {
    const here = queue.shift()!;
    if (here.x === scene.friend.x && here.y === scene.friend.y) break;
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [0, -1],
      [-1, 0],
    ]) {
      const next = { x: here.x + dx, y: here.y + dy };
      if (!ok(next.x, next.y) || from.has(key(next))) continue;
      if (Math.abs(height[next.x][next.y] - height[here.x][here.y]) > 1) continue;
      from.set(key(next), key(here));
      queue.push(next);
    }
  }
  if (!from.has(key(scene.friend))) return null;
  const path: (Spot & { layer: number })[] = [];
  for (let k = key(scene.friend); k !== -1; k = from.get(k)!) {
    const x = Math.floor(k / PLATE);
    const y = k % PLATE;
    path.unshift({ x, y, layer: height[x][y] });
  }
  // Stop one cell short: Torki stands next to his friend, not on top of him.
  return path.slice(0, -1);
}
