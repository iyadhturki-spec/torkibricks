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

export type StoryWorld = 'journey' | 'rescue' | 'jungle';
export const WORLDS: StoryWorld[] = ['journey', 'rescue', 'jungle'];
export type HelperKind = 'firefighter' | 'police' | 'gorilla' | 'monkey';

export interface StoryScene {
  id: string;
  world: StoryWorld;
  /**
   * A helper with one ability: the firefighter puts out fire, the police officer stops traffic,
   * the gorilla pushes rocks away, the monkey climbs two layers in one hop and unties the rope.
   */
  helper?: { kind: HelperKind; at: Spot };
  /** Something Torki will not pass until the helper has dealt with it. */
  hazard?: { kind: 'fire' | 'traffic' | 'rock' | 'rope'; cells: Spot[]; cars?: Spot[] };
  /** Land that appears once the helper has done the job: the vine ladder the monkey lets down. */
  reward?: Brick[];
  /** The helper needs a vehicle first: the child builds it from this model. */
  truck?: Brick[];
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
const cells = (x0: number, x1: number, y0: number, y1: number): Spot[] => {
  const out: Spot[] = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push({ x, y });
  return out;
};
const strip = (x0: number, x1: number): Spot[] => cells(x0, x1, 0, PLATE - 1);

/** The fire truck, as the child builds it: four bricks standing on the ground. */
const TRUCK: Brick[] = [
  { id: 'truck:base', x: 0, y: 0, z: 1, w: 4, d: 2, color: 'red' },
  { id: 'truck:cab', x: 0, y: 0, z: 2, w: 2, d: 2, color: 'white' },
  { id: 'truck:back', x: 2, y: 0, z: 2, w: 2, d: 2, color: 'red' },
  { id: 'truck:light', x: 0, y: 0, z: 3, w: 1, d: 2, color: 'blue' },
];

export const STORY: StoryScene[] = [
  {
    id: 'river',
    world: 'journey',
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
    world: 'journey',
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
    world: 'journey',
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
  {
    // Rescue Town. The fire station stands on a hill at the far side; the fire burns on the bridge.
    id: 'fire',
    world: 'rescue',
    land: [
      block('f1', 7, 0, 0, 5, 12, 'green'),
      block('f2', 0, 0, 0, 5, 12, 'green'),
      block('f3', 5, 5, 0, 2, 2, 'brown'),
      block('f4', 0, 8, 1, 3, 4, 'white'),
      block('f5', 0, 8, 2, 3, 4, 'red'),
    ],
    water: [...cells(5, 6, 0, 4), ...cells(5, 6, 7, 11)],
    torki: { x: 9, y: 8 },
    friend: { x: 2, y: 3 },
    helper: { kind: 'firefighter', at: { x: 1, y: 9 } },
    hazard: { kind: 'fire', cells: cells(5, 6, 5, 6) },
    colors: ['yellow', 'orange', 'blue'],
    sizes: [
      [1, 2],
      [2, 2],
      [2, 4],
    ],
  },
  {
    id: 'truck',
    world: 'rescue',
    land: [block('t1', 0, 0, 0, 12, 4, 'green'), block('t2', 0, 4, 0, 12, 4, 'black'), block('t3', 0, 8, 0, 12, 4, 'green')],
    water: [],
    torki: { x: 10, y: 9 },
    friend: { x: 0, y: 5 },
    helper: { kind: 'firefighter', at: { x: 9, y: 1 } },
    hazard: { kind: 'fire', cells: cells(2, 2, 4, 7) },
    truck: TRUCK,
    colors: ['red', 'white', 'blue', 'yellow'],
    sizes: [
      [1, 2],
      [2, 2],
      [2, 4],
    ],
  },
  {
    id: 'crossing',
    world: 'rescue',
    land: [
      block('x1', 0, 0, 0, 5, 12, 'green'),
      block('x2', 5, 0, 0, 2, 12, 'black'),
      block('x3', 9, 0, 0, 3, 2, 'white'),
      block('x4', 7, 4, 0, 5, 8, 'green'),
    ],
    water: [...cells(7, 11, 2, 3), ...cells(7, 8, 0, 1)],
    torki: { x: 10, y: 7 },
    friend: { x: 1, y: 6 },
    helper: { kind: 'police', at: { x: 10, y: 0 } },
    hazard: { kind: 'traffic', cells: strip(5, 6), cars: [{ x: 5, y: 2 }, { x: 6, y: 9 }] },
    colors: ['red', 'yellow', 'orange'],
    sizes: [
      [2, 2],
      [2, 4],
    ],
  },
  {
    // Jungle. The gorilla lives on a little island; rocks block the bridge.
    id: 'boulder',
    world: 'jungle',
    land: [
      block('b1', 0, 0, 0, 5, 12, 'green'),
      block('b2', 5, 7, 0, 2, 2, 'brown'),
      block('b3', 9, 0, 0, 3, 2, 'brown'),
      block('b4', 7, 4, 0, 5, 8, 'green'),
    ],
    water: [...cells(5, 6, 0, 6), ...cells(5, 6, 9, 11), ...cells(7, 11, 2, 3), ...cells(7, 8, 0, 1)],
    torki: { x: 10, y: 9 },
    friend: { x: 1, y: 6 },
    helper: { kind: 'gorilla', at: { x: 10, y: 0 } },
    hazard: { kind: 'rock', cells: cells(5, 6, 7, 8) },
    colors: ['yellow', 'orange', 'red'],
    sizes: [
      [2, 2],
      [2, 4],
    ],
  },
  {
    // The cliff is three bricks high. The monkey climbs two at a time, so one step is enough for her.
    id: 'vine',
    world: 'jungle',
    land: [block('v1', 0, 0, 0, 5, 12, 'brown'), block('v2', 0, 0, 1, 5, 12, 'brown'), block('v3', 0, 0, 2, 5, 12, 'green')],
    water: [],
    torki: { x: 9, y: 8 },
    friend: { x: 2, y: 6 },
    helper: { kind: 'monkey', at: { x: 8, y: 4 } },
    hazard: { kind: 'rope', cells: [{ x: 4, y: 1 }] },
    reward: [block('vr1', 6, 1, 0, 1, 2, 'brown'), block('vr2', 5, 1, 0, 1, 2, 'brown'), block('vr3', 5, 1, 1, 1, 2, 'brown')],
    colors: ['yellow', 'purple', 'white'],
    sizes: [
      [1, 2],
      [2, 2],
    ],
  },
  {
    id: 'falls',
    world: 'jungle',
    land: [
      block('w1', 8, 0, 0, 4, 12, 'green'),
      block('w2', 0, 0, 0, 6, 12, 'green'),
      block('w3', 0, 0, 1, 3, 12, 'brown'),
      block('w4', 0, 0, 2, 3, 12, 'green'),
    ],
    water: strip(6, 7),
    torki: { x: 10, y: 7 },
    friend: { x: 1, y: 6 },
    helper: { kind: 'monkey', at: { x: 10, y: 3 } },
    hazard: { kind: 'rope', cells: [{ x: 2, y: 1 }] },
    reward: [block('wr1', 3, 1, 1, 1, 2, 'brown')],
    colors: ['red', 'yellow', 'blue'],
    sizes: [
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

type Node = Spot & { layer: number };

/** The fixed land of a scene; the reward (a vine ladder) is part of it once the helper is done. */
export const landOf = (scene: StoryScene, cleared: boolean): Brick[] => (cleared && scene.reward ? [...scene.land, ...scene.reward] : scene.land);

/** Breadth-first search over places one can stand, hopping one cell and at most one layer at a time. */
function search(scene: StoryScene, built: Brick[], from: Spot, isGoal: (n: Node) => boolean, banned: Spot[], climb = 1): Node[] | null {
  const all = [...scene.land, ...built];
  const wet = new Set(scene.water.map((s) => `${s.x},${s.y}`));
  const no = new Set(banned.map((s) => `${s.x},${s.y}`));
  // filled[x][y] = the layers a brick occupies in that cell.
  const filled: Set<number>[][] = Array.from({ length: PLATE }, () => Array.from({ length: PLATE }, () => new Set<number>()));
  for (const b of all) {
    for (let x = Math.max(0, b.x); x < Math.min(PLATE, b.x + b.w); x++) {
      for (let y = Math.max(0, b.y); y < Math.min(PLATE, b.y + b.d); y++) filled[x][y].add(b.z);
    }
  }
  /** Can one stand in this cell with feet at this layer? */
  const floor = (x: number, y: number, layer: number) => {
    if (x < 0 || y < 0 || x >= PLATE || y >= PLATE || filled[x][y].has(layer) || no.has(`${x},${y}`)) return false;
    return layer === 0 ? !wet.has(`${x},${y}`) : filled[x][y].has(layer - 1);
  };
  const start = { ...from, layer: heightAt(scene.land, from.x, from.y) };
  if (!floor(start.x, start.y, start.layer)) return null;

  const key = (n: Node) => `${n.x},${n.y},${n.layer}`;
  const cameFrom = new Map<string, Node | null>([[key(start), null]]);
  const queue: Node[] = [start];
  let goal: Node | null = null;
  while (queue.length > 0) {
    const here = queue.shift()!;
    if (isGoal(here)) {
      goal = here;
      break;
    }
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [0, -1],
      [-1, 0],
    ]) {
      for (const dl of climb > 1 ? [0, 1, -1, 2, -2] : [0, 1, -1]) {
        const next = { x: here.x + dx, y: here.y + dy, layer: here.layer + dl };
        if (next.layer < 0 || cameFrom.has(key(next)) || !floor(next.x, next.y, next.layer)) continue;
        cameFrom.set(key(next), here);
        queue.push(next);
      }
    }
  }
  if (!goal) return null;
  const path: Node[] = [];
  for (let n: Node | null = goal; n; n = cameFrom.get(key(n)) ?? null) path.unshift(n);
  return path;
}

/**
 * The shortest way from Torki to his friend, hopping one cell at a time. He stands on the
 * plate or on top of a brick, can climb or drop one layer per hop, cannot stand in open
 * water, and needs free space where he stands. A brick hanging in the air above him is a
 * roof, not a floor: he only gets onto it by climbing. Returns null when there is no way yet,
 * and always while a fire burns or traffic runs: Torki waits for the helper (`cleared`).
 */
export function findPath(scene: StoryScene, built: Brick[], cleared = false): Node[] | null {
  if (scene.hazard && !cleared) return null;
  if (scene.reward) scene = { ...scene, land: landOf(scene, true) };
  const goalLayer = heightAt(scene.land, scene.friend.x, scene.friend.y);
  const path = search(scene, built, scene.torki, (n) => n.x === scene.friend.x && n.y === scene.friend.y && n.layer === goalLayer, scene.hazard?.cars ?? []);
  // Stop one cell short: Torki stands next to his friend, not on top of him.
  return path ? path.slice(0, -1) : null;
}

/**
 * The helper's way to the trouble: to any place right next to the fire or the road.
 * `from` is where the helper (or the finished truck) starts.
 */
export function helperPath(scene: StoryScene, built: Brick[], from: Spot | undefined = scene.helper?.at): Node[] | null {
  const hazard = scene.hazard;
  if (!hazard || !from) return null;
  const near = (n: Node) =>
    hazard.cells.some((c) => Math.abs(c.x - n.x) + Math.abs(c.y - n.y) === 1 && Math.abs(heightAt(scene.land, c.x, c.y) - n.layer) <= 1);
  return search(scene, built, from, near, hazard.cells, scene.helper?.kind === 'monkey' ? 2 : 1);
}

/** Where a truck built from these bricks starts to drive: the middle of the build, on the ground. */
export function truckStart(built: Brick[]): Spot {
  const x0 = Math.min(...built.map((b) => b.x));
  const x1 = Math.max(...built.map((b) => b.x + b.w));
  const y0 = Math.min(...built.map((b) => b.y));
  const y1 = Math.max(...built.map((b) => b.y + b.d));
  return { x: Math.min(PLATE - 1, Math.floor((x0 + x1) / 2)), y: Math.min(PLATE - 1, Math.floor((y0 + y1) / 2)) };
}
