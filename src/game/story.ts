/**
 * Story mode. Each scene is a small place with one problem: Torki cannot reach his friend.
 * The child builds the way (a bridge, steps), and when a path exists Torki walks it.
 * Scenes are data; the rules below decide where Torki can walk.
 */
import { BRICK, fromLayers, topOf, type Brick } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

import { fills, PLATE } from './build3d';

export interface Spot {
  x: number;
  y: number;
}

export type StoryWorld = 'journey' | 'rescue' | 'jungle' | 'pond' | 'ice';
export const WORLDS: StoryWorld[] = ['journey', 'rescue', 'jungle', 'pond', 'ice'];
export type HelperKind = 'firefighter' | 'police' | 'gorilla' | 'monkey' | 'duck' | 'penguin';

export interface StoryScene {
  id: string;
  world: StoryWorld;
  /**
   * A helper with one ability: the firefighter puts out fire, the police officer stops traffic,
   * the gorilla pushes rocks away, the monkey climbs two layers in one hop and unties the rope,
   * the duck swims and unties the raft, the penguin slides over the ice until something stops it.
   */
  helper?: { kind: HelperKind; at: Spot };
  /** Something Torki will not pass until the helper has dealt with it. */
  hazard?: { kind: 'fire' | 'traffic' | 'rock' | 'rope' | 'ice'; cells: Spot[]; cars?: Spot[] };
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

const block = (id: string, x: number, y: number, z: number, w: number, d: number, color: BrickColor): Brick => ({ id: `land:${id}`, x, y, z: z * BRICK, w, d, color });
const cells = (x0: number, x1: number, y0: number, y1: number): Spot[] => {
  const out: Spot[] = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push({ x, y });
  return out;
};
const strip = (x0: number, x1: number): Spot[] => cells(x0, x1, 0, PLATE - 1);

/** The fire truck, as the child builds it: four bricks standing on the ground. */
const TRUCK: Brick[] = fromLayers([
  { id: 'truck:base', x: 0, y: 0, z: 1, w: 4, d: 2, color: 'red' },
  { id: 'truck:cab', x: 0, y: 0, z: 2, w: 2, d: 2, color: 'white' },
  { id: 'truck:back', x: 2, y: 0, z: 2, w: 2, d: 2, color: 'red' },
  { id: 'truck:light', x: 0, y: 0, z: 3, w: 1, d: 2, color: 'blue' },
]);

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
  {
    // The Pond. The water is too wide for bricks; the duck swims over and unties the raft.
    id: 'pond',
    world: 'pond',
    land: [
      block('p1', 8, 0, 0, 4, 12, 'green'),
      block('p2', 0, 0, 0, 4, 12, 'green'),
      block('p3', 9, 0, 1, 3, 3, 'brown'),
      block('p4', 9, 0, 2, 3, 3, 'green'),
    ],
    water: strip(4, 7),
    torki: { x: 10, y: 8 },
    friend: { x: 1, y: 5 },
    helper: { kind: 'duck', at: { x: 10, y: 1 } },
    hazard: { kind: 'rope', cells: [{ x: 3, y: 6 }] },
    reward: [block('pr', 4, 6, 0, 4, 2, 'brown')],
    colors: ['red', 'orange', 'white'],
    sizes: [
      [1, 2],
      [2, 2],
    ],
  },
  {
    // The raft is tied up on a high ledge: the duck needs a step on the far bank.
    id: 'ledge',
    world: 'pond',
    land: [
      block('l1', 8, 0, 0, 4, 12, 'green'),
      block('l2', 0, 0, 0, 4, 12, 'green'),
      block('l3', 0, 0, 1, 4, 5, 'brown'),
      block('l4', 0, 0, 2, 4, 5, 'green'),
    ],
    water: strip(4, 7),
    torki: { x: 10, y: 8 },
    friend: { x: 1, y: 9 },
    helper: { kind: 'duck', at: { x: 9, y: 3 } },
    hazard: { kind: 'rope', cells: [{ x: 3, y: 4 }] },
    reward: [block('lr', 4, 8, 0, 4, 2, 'brown')],
    colors: ['red', 'orange', 'white'],
    sizes: [
      [1, 2],
      [2, 2],
    ],
  },
  {
    // Both pond problems at once: the duck is up on her rock and the raft is tied on the far ledge.
    id: 'reeds',
    world: 'pond',
    land: [
      block('r1', 8, 0, 0, 4, 12, 'green'),
      block('r2', 0, 0, 0, 4, 12, 'green'),
      block('r3', 9, 0, 1, 3, 3, 'brown'),
      block('r4', 9, 0, 2, 3, 3, 'green'),
      block('r5', 0, 0, 1, 4, 5, 'brown'),
      block('r6', 0, 0, 2, 4, 5, 'green'),
    ],
    water: strip(4, 7),
    torki: { x: 10, y: 8 },
    friend: { x: 1, y: 9 },
    helper: { kind: 'duck', at: { x: 10, y: 1 } },
    hazard: { kind: 'rope', cells: [{ x: 3, y: 4 }] },
    reward: [block('rr', 4, 8, 0, 4, 2, 'brown')],
    colors: ['red', 'orange', 'white'],
    sizes: [
      [1, 2],
      [2, 2],
    ],
  },
  {
    // Ice land. The friend is in the igloo behind a block of ice. The penguin slides until something stops him.
    id: 'slide',
    world: 'ice',
    land: [block('i1', 0, 0, 0, 12, 12, 'white'), block('i2', 0, 5, 1, 3, 1, 'blue'), block('i3', 0, 7, 1, 3, 1, 'blue')],
    water: [],
    torki: { x: 9, y: 9 },
    friend: { x: 1, y: 6 },
    helper: { kind: 'penguin', at: { x: 10, y: 2 } },
    hazard: { kind: 'ice', cells: [{ x: 2, y: 6 }] },
    colors: ['red', 'yellow', 'purple'],
    sizes: [
      [1, 1],
      [1, 2],
    ],
  },
  {
    // A hole in the ice stops the easy way: two stoppers are needed.
    id: 'hole',
    world: 'ice',
    land: [
      block('o1', 0, 0, 0, 12, 3, 'white'),
      block('o2', 0, 3, 0, 6, 1, 'white'),
      block('o3', 7, 3, 0, 5, 1, 'white'),
      block('o4', 0, 4, 0, 12, 8, 'white'),
      block('o5', 0, 2, 1, 3, 1, 'blue'),
      block('o6', 0, 4, 1, 3, 1, 'blue'),
    ],
    water: [{ x: 6, y: 3 }],
    torki: { x: 11, y: 6 },
    friend: { x: 1, y: 3 },
    helper: { kind: 'penguin', at: { x: 9, y: 9 } },
    hazard: { kind: 'ice', cells: [{ x: 2, y: 3 }] },
    colors: ['red', 'yellow', 'purple'],
    sizes: [
      [1, 1],
      [1, 2],
    ],
  },
  {
    // An ice rock sits in the way of the easy slide: the penguin has to turn a corner first.
    id: 'maze',
    world: 'ice',
    land: [block('m1', 0, 0, 0, 12, 12, 'white'), block('m2', 0, 5, 1, 3, 1, 'blue'), block('m3', 0, 7, 1, 3, 1, 'blue'), block('m4', 6, 6, 1, 1, 1, 'blue')],
    water: [],
    torki: { x: 10, y: 10 },
    friend: { x: 1, y: 6 },
    helper: { kind: 'penguin', at: { x: 8, y: 1 } },
    hazard: { kind: 'ice', cells: [{ x: 2, y: 6 }] },
    colors: ['red', 'yellow', 'purple'],
    sizes: [
      [1, 1],
      [1, 2],
    ],
  },
];

export const getScene = (id: string) => STORY.find((s) => s.id === id);

/** How high one can stand on a cell: the top of the highest piece there, in plates. */
export function heightAt(bricks: Brick[], x: number, y: number): number {
  let h = 0;
  for (const b of bricks) {
    if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.d) h = Math.max(h, topOf(b));
  }
  return h;
}

export type Node = Spot & { layer: number };

/** The fixed land of a scene; the reward (a vine ladder) is part of it once the helper is done. */
export const landOf = (scene: StoryScene, cleared: boolean): Brick[] => (cleared && scene.reward ? [...scene.land, ...scene.reward] : scene.land);

/** Builds the test "can one stand in this cell with feet at this layer?". Swimmers may also be in open water. */
export function floorOf(scene: Pick<StoryScene, 'land' | 'water'>, built: Brick[], banned: Spot[], swim = false, size = PLATE) {
  const all = [...scene.land, ...built];
  const wet = new Set(scene.water.map((s) => `${s.x},${s.y}`));
  const no = new Set(banned.map((s) => `${s.x},${s.y}`));
  // filled[x][y] = the layers a brick occupies in that cell.
  const filled: Set<number>[][] = Array.from({ length: size }, () => Array.from({ length: size }, () => new Set<number>()));
  for (const b of all) {
    for (const f of fills(b)) {
      if (f.x < 0 || f.y < 0 || f.x >= size || f.y >= size) continue;
      for (let z = f.from; z < f.to; z++) filled[f.x][f.y].add(z);
    }
  }
  // Feet at `layer` (in plates): something solid right under them, and one brick of room above.
  return (x: number, y: number, layer: number) => {
    if (x < 0 || y < 0 || x >= size || y >= size || no.has(`${x},${y}`)) return false;
    for (let z = layer; z < layer + BRICK; z++) if (filled[x][y].has(z)) return false;
    return layer === 0 ? swim || !wet.has(`${x},${y}`) : filled[x][y].has(layer - 1);
  };
}

/** The height changes one hop can take, smallest first: up to `bricks` bricks up or down, counted in plates. */
export const hops = (bricks = 1): number[] => Array.from({ length: bricks * BRICK * 2 + 1 }, (_, i) => (i % 2 ? (i + 1) / 2 : -i / 2));

/** Breadth-first search over places one can stand, hopping one cell and at most `climb` bricks up or down at a time. */
function search(scene: StoryScene, built: Brick[], from: Spot, isGoal: (n: Node) => boolean, banned: Spot[], climb = 1, swim = false): Node[] | null {
  const floor = floorOf(scene, built, banned, swim);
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
      for (const dl of hops(climb)) {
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
    hazard.cells.some((c) => Math.abs(c.x - n.x) + Math.abs(c.y - n.y) === 1 && Math.abs(heightAt(scene.land, c.x, c.y) - n.layer) <= BRICK);
  const kind = scene.helper?.kind;
  if (kind === 'penguin') return slide(scene, built, from, near, [...hazard.cells, scene.torki, scene.friend]);
  return search(scene, built, from, near, hazard.cells, kind === 'monkey' ? 2 : 1, kind === 'duck');
}

/**
 * The penguin's way: he pushes off in one direction and slides over the flat ice until the
 * next cell cannot be entered (a brick, a wall, a hole, a friend, the edge). The path lists
 * every cell he glides over.
 */
function slide(scene: StoryScene, built: Brick[], from: Spot, isGoal: (n: Node) => boolean, banned: Spot[]): Node[] | null {
  const floor = floorOf(scene, built, banned);
  const start = { ...from, layer: heightAt(scene.land, from.x, from.y) };
  const key = (n: Node) => `${n.x},${n.y}`;
  const cameFrom = new Map<string, { stop: Node; run: Node[] } | null>([[key(start), null]]);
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
      const run: Node[] = [];
      let at = here;
      while (floor(at.x + dx, at.y + dy, at.layer)) {
        at = { x: at.x + dx, y: at.y + dy, layer: at.layer };
        run.push(at);
      }
      if (run.length === 0 || cameFrom.has(key(at))) continue;
      cameFrom.set(key(at), { stop: here, run });
      queue.push(at);
    }
  }
  if (!goal) return null;
  const path: Node[] = [];
  for (let n: Node = goal; ; ) {
    const step = cameFrom.get(key(n));
    if (!step) {
      path.unshift(n);
      break;
    }
    path.unshift(...step.run);
    n = step.stop;
  }
  return path;
}

/** Where a truck built from these bricks starts to drive: the middle of the build, on the ground. */
export function truckStart(built: Brick[]): Spot {
  const x0 = Math.min(...built.map((b) => b.x));
  const x1 = Math.max(...built.map((b) => b.x + b.w));
  const y0 = Math.min(...built.map((b) => b.y));
  const y1 = Math.max(...built.map((b) => b.y + b.d));
  return { x: Math.min(PLATE - 1, Math.floor((x0 + x1) / 2)), y: Math.min(PLATE - 1, Math.floor((y0 + y1) / 2)) };
}
