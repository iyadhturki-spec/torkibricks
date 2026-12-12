/**
 * Builder's quests and the child's own worlds. A quest names a form to build (a tower, a pyramid,
 * a bridge boats can pass under, a pen the kitten cannot leave) and `measure` looks at the bricks
 * and says how far the build has come. There is no single right answer: any build that has the form wins.
 */
import { BRICK, topOf, type Brick } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

import { fills, PLATE, WORLD } from './build3d';
import { key, reach, type Look } from './missions';
import { floorOf, heightAt, hops, type Node, type Spot, type StoryWorld } from './story';

export const ALL_COLORS: BrickColor[] = ['red', 'orange', 'yellow', 'lime', 'green', 'teal', 'blue', 'purple', 'pink', 'white', 'black', 'brown', 'sand', 'peach', 'mint', 'sky', 'lavender', 'grey', 'clear', 'clearBlue', 'clearRed', 'clearYellow', 'clearGreen', 'clearOrange'];
export const ALL_SIZES: [number, number][] = [
  [1, 1],
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 2],
  [2, 3],
  [2, 4],
  [2, 6],
];

const block = (id: string, x: number, y: number, z: number, w: number, d: number, color: BrickColor): Brick => ({ id: `land:${id}`, x, y, z: z * BRICK, w, d, color });
const area = (x0: number, x1: number, y0: number, y1: number): Spot[] => {
  const out: Spot[] = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push({ x, y });
  return out;
};

export interface Progress {
  now: number;
  goal: number;
  done: boolean;
}

export interface Quest {
  id: string;
  scenery: StoryWorld;
  land: Brick[];
  water: Spot[];
  /** Water too deep to stand a brick in: whatever crosses it must be up in the air. */
  deep?: Spot[];
  /** Someone who is part of the puzzle. */
  guest?: { look: Look; at: Spot };
  /** A flag to reach. */
  flag?: Spot;
  /** The friend who moves into the child's worlds when the quest is done. */
  friend: Look;
  measure: (built: Brick[]) => Progress;
}

/** Every bit of space a piece fills, as "x,y,z" (z in plates) with its colour. */
export function filled(bricks: Brick[]): Map<string, BrickColor> {
  const out = new Map<string, BrickColor>();
  for (const b of bricks) for (const f of fills(b)) for (let z = f.from; z < f.to; z++) out.set(`${f.x},${f.y},${z}`, b.color);
  return out;
}
const upTo = (now: number, goal: number): Progress => ({ now: Math.min(now, goal), goal, done: now >= goal });
const yesNo = (done: boolean): Progress => ({ now: done ? 1 : 0, goal: 1, done });

/** What is filled without a gap, from the ground up, in one cell: one entry per plate of height. */
function column(cells: Map<string, BrickColor>, x: number, y: number): BrickColor[] {
  const out: BrickColor[] = [];
  for (let z = 0; cells.has(`${x},${y},${z}`); z++) out.push(cells.get(`${x},${y},${z}`)!);
  return out;
}

/** How high the build reaches, in whole bricks. */
export const towerHeight = (built: Brick[]) => Math.floor(built.reduce((h, b) => Math.max(h, topOf(b)), 0) / BRICK);

/** The most colours in one column: a rainbow tower has a new colour on every piece. */
export function rainbow(built: Brick[]): number {
  const cells = filled(built);
  let best = 0;
  for (let x = 0; x < PLATE; x++) for (let y = 0; y < PLATE; y++) best = Math.max(best, new Set(column(cells, x, y)).size);
  return best;
}

/** The longest straight run of cells that are all at least `high` layers tall. */
export function wallLength(built: Brick[], high: number): number {
  const cells = filled(built);
  const tall = (x: number, y: number) => column(cells, x, y).length >= high * BRICK;
  let best = 0;
  for (let a = 0; a < PLATE; a++) {
    let alongX = 0;
    let alongY = 0;
    for (let b = 0; b < PLATE; b++) {
      alongX = tall(b, a) ? alongX + 1 : 0;
      alongY = tall(a, b) ? alongY + 1 : 0;
      best = Math.max(best, alongX, alongY);
    }
  }
  return best;
}

/** Layers of a pyramid: each one rests fully on the one below and is smaller than it. The ground layer needs at least 16 studs. */
export function pyramidLayers(built: Brick[]): number {
  const cells = [...filled(built).keys()].map((k) => k.split(',').map(Number));
  // A layer is one brick of height: what is filled at the bottom plate of that brick.
  const layer = (n: number) => cells.filter((c) => c[2] === n * BRICK);
  let below = layer(0);
  if (below.length < 16) return 0;
  let n = 1;
  for (let z = 1; ; z++) {
    const here = layer(z);
    if (here.length === 0 || here.length >= below.length || !here.every((c) => below.some((b) => b[0] === c[0] && b[1] === c[1]))) break;
    below = here;
    n++;
  }
  return n;
}

/** Studs that have a twin of the same colour on the other side of the middle line, and all studs. */
export function mirrored(built: Brick[]): { matched: number; total: number } {
  const cells = filled(built);
  let matched = 0;
  for (const [k, colour] of cells) {
    const [x, y, z] = k.split(',').map(Number);
    if (cells.get(`${PLATE - 1 - x},${y},${z}`) === colour) matched++;
  }
  // Counted in whole bricks, so a plate is a third: equal only when every piece has its twin.
  return { matched: Math.floor(matched / BRICK), total: Math.ceil(cells.size / BRICK) };
}

/** The longest straight run of studs covered by tiles, seen from above. */
export function tileRoad(built: Brick[]): number {
  const paved = new Set<string>();
  for (const b of built) if (b.kind === 'tile') for (let x = b.x; x < b.x + b.w; x++) for (let y = b.y; y < b.y + b.d; y++) paved.add(`${x},${y}`);
  let best = 0;
  for (const k of paved) {
    const [x, y] = k.split(',').map(Number);
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      if (paved.has(`${x - dx},${y - dy}`)) continue;
      let n = 0;
      while (paved.has(`${x + dx * n},${y + dy * n}`)) n++;
      best = Math.max(best, n);
    }
  }
  return best;
}

/** The parts of a house that are there: a door, a window, and four slopes up on the roof. */
export function houseParts(built: Brick[]): number {
  const has = (kind: Brick['kind']) => (built.some((b) => b.kind === kind) ? 1 : 0);
  const roof = built.filter((b) => b.kind === 'slope' && b.z >= 2 * BRICK).length;
  return has('door') + has('window') + Math.min(roof, 4);
}

const stand = (land: Brick[], s: Spot): Node => ({ ...s, layer: heightAt(land, s.x, s.y) });
const atEdge = (n: Node) => n.x === 0 || n.y === 0 || n.x === PLATE - 1 || n.y === PLATE - 1;

const PLAIN = { land: [] as Brick[], water: [] as Spot[] };
const TORKI: Look = { tint: 'blue', hat: 'torki' };
const MID: Spot = { x: 6, y: 6 };

const CANAL = { land: [block('k1', 0, 0, 0, 4, 12, 'green'), block('k2', 8, 0, 0, 4, 12, 'green')], water: area(4, 7, 0, 11) };
const TOWER_LAND = [0, 1, 2, 3, 4].map((z) => block(`s${z}`, 0, 4, z, 3, 4, z === 4 ? 'green' : 'brown'));

export const QUESTS: Quest[] = [
  { id: 'tower', scenery: 'journey', ...PLAIN, friend: { tint: 'yellow', hat: 'duck' }, measure: (b) => upTo(towerHeight(b), 6) },
  { id: 'rainbow', scenery: 'journey', ...PLAIN, friend: { tint: 'orange', hat: 'cat' }, measure: (b) => upTo(rainbow(b), 6) },
  { id: 'wall', scenery: 'rescue', ...PLAIN, friend: { tint: 'white', hat: 'rabbit' }, measure: (b) => upTo(wallLength(b, 3), 8) },
  { id: 'pyramid', scenery: 'journey', ...PLAIN, friend: { tint: 'brown', hat: 'monkey' }, measure: (b) => upTo(pyramidLayers(b), 4) },
  {
    // A stair with real steps: the flag stands five bricks up.
    id: 'stairs',
    scenery: 'jungle',
    land: TOWER_LAND,
    water: [],
    guest: { look: TORKI, at: { x: 9, y: 6 } },
    flag: { x: 1, y: 6 },
    friend: { tint: 'black', hat: 'penguin' },
    measure: (b) => {
      const scene = { land: TOWER_LAND, water: [] };
      const came = reach(floorOf(scene, b, []), stand(TOWER_LAND, { x: 9, y: 6 }));
      const top = Math.max(...[...came.values()].map((c) => c.node.layer));
      return { ...upTo(Math.floor(top / BRICK), 5), done: came.has(key(stand(TOWER_LAND, { x: 1, y: 6 }))) };
    },
  },
  {
    // A roof over Torki's head, and he must still be able to walk out.
    id: 'roof',
    scenery: 'rescue',
    ...PLAIN,
    guest: { look: TORKI, at: MID },
    friend: { tint: 'black', hat: 'gorilla' },
    measure: (b) => {
      const covered = b.some((k) => k.z >= 2 * BRICK && MID.x >= k.x && MID.x < k.x + k.w && MID.y >= k.y && MID.y < k.y + k.d);
      const out = [...reach(floorOf(PLAIN, b, []), { ...MID, layer: 0 }).values()].some((c) => atEdge(c.node));
      return yesNo(covered && out);
    },
  },
  {
    // A pen: the kitten hops over one brick, so the fence must be two high all the way round, with room to play inside.
    id: 'pen',
    scenery: 'journey',
    ...PLAIN,
    guest: { look: { tint: 'orange', hat: 'cat' }, at: MID },
    friend: { tint: 'purple', hat: 'rabbit' },
    measure: (b) => {
      const came = [...reach(floorOf(PLAIN, b, []), { ...MID, layer: 0 }).values()];
      const inside = came.filter((c) => c.node.layer === 0).length;
      return { now: Math.min(inside, 9), goal: 9, done: inside >= 9 && !came.some((c) => atEdge(c.node)) };
    },
  },
  {
    // The canal is deep and boats must pass: the bridge has to go over it, high up, with steps at both ends.
    id: 'bridge',
    scenery: 'pond',
    ...CANAL,
    deep: CANAL.water,
    guest: { look: TORKI, at: { x: 10, y: 6 } },
    flag: { x: 1, y: 6 },
    friend: { tint: 'white', hat: 'duck' },
    measure: (b) => yesNo(reach(floorOf(CANAL, b, []), stand(CANAL.land, { x: 10, y: 6 })).has(key(stand(CANAL.land, { x: 1, y: 6 })))),
  },
  {
    // Two halves that match like a butterfly: same shape, same colours on both sides of the middle.
    id: 'mirror',
    scenery: 'jungle',
    ...PLAIN,
    friend: { tint: 'yellow', hat: 'monkey' },
    measure: (b) => {
      const { matched, total } = mirrored(b);
      const goal = Math.max(24, total);
      return { now: matched, goal, done: total >= 24 && matched === total };
    },
  },
  {
    // The big one: thirty bricks, five layers high, four colours.
    id: 'castle',
    scenery: 'ice',
    ...PLAIN,
    friend: { tint: 'blue', hat: 'penguin' },
    measure: (b) => {
      const ok = towerHeight(b) >= 5 && new Set(b.map((k) => k.color)).size >= 4;
      return { now: Math.min(b.length, 30), goal: 30, done: b.length >= 30 && ok };
    },
  },
  // The first quests for the new pieces.
  { id: 'road', scenery: 'rescue', ...PLAIN, friend: { tint: 'grey', hat: 'rabbit' }, measure: (b) => upTo(tileRoad(b), 8) },
  { id: 'house', scenery: 'journey', ...PLAIN, friend: { tint: 'pink', hat: 'cat' }, measure: (b) => upTo(houseParts(b), 6) },
];

export const getQuest = (id: string) => QUESTS.find((q) => q.id === id);

/** The child's own worlds: four big lands to build on, each kept as it was left. */
export interface WorldLand {
  id: 'meadow' | 'lake' | 'hills' | 'snow' | 'town' | 'island';
  scenery: StoryWorld;
  /** Studs along each side of the table. */
  size: number;
  land: Brick[];
  water: Spot[];
}
const W = WORLD;
export const LANDS: WorldLand[] = [
  { id: 'meadow', scenery: 'journey', size: W, land: [], water: [] },
  // Green banks all around a wide lake in the middle.
  { id: 'lake', scenery: 'pond', size: W, land: [block('l1', 0, 0, 0, W, 8, 'green'), block('l2', 0, 24, 0, W, 8, 'green'), block('l3', 0, 8, 0, 8, 16, 'green'), block('l4', 24, 8, 0, 8, 16, 'green')], water: area(8, 23, 8, 23) },
  // Hills in three steps on the far side, a river, and a flat bank on the near side.
  { id: 'hills', scenery: 'jungle', size: W, land: [block('h1', 0, 0, 0, 13, W, 'green'), block('h2', 0, 0, 1, 8, W, 'brown'), block('h3', 0, 0, 2, 5, 18, 'green'), block('h4', 20, 0, 0, 12, W, 'green')], water: area(13, 19, 0, W - 1) },
  { id: 'snow', scenery: 'ice', size: W, land: [block('n1', 0, 0, 0, W, W, 'white'), block('n2', 0, 0, 1, 8, 8, 'blue'), block('n3', 0, 0, 2, 5, 5, 'white')], water: [] },
  // An empty place beside the rescue town, for streets and houses.
  { id: 'town', scenery: 'rescue', size: W, land: [], water: [] },
  // Sea all around, and one island in the middle to build out from.
  { id: 'island', scenery: 'pond', size: W, land: [block('i1', 8, 8, 0, 16, 16, 'sand'), block('i2', 11, 11, 1, 10, 10, 'green')], water: area(0, W - 1, 0, W - 1).filter((s) => s.x < 8 || s.x > 23 || s.y < 8 || s.y > 23) },
];
/**
 * A build from the small table, moved to the middle of the big one. Only where the ground there is
 * the same as it was: the meadow and the snow land. The lake and the hills have a new shape, so
 * they start fresh (the old build stays in storage, untouched).
 */
export function carryOver(land: WorldLand, old: Brick[]): Brick[] {
  if (land.id !== 'meadow' && land.id !== 'snow') return [];
  const by = (land.size - PLATE) / 2;
  return old.map((b) => ({ ...b, x: b.x + by, y: b.y + by }));
}

export const getLand = (id: string) => LANDS.find((l) => l.id === id);

/** The friends who live in the child's worlds: Torki, and one more for every quest that is done. */
export const worldFriends = (stars: Record<string, number>): Look[] => [TORKI, ...QUESTS.filter((q) => stars[`quest-${q.id}`]).map((q) => q.friend)];

/** Where the friends stand when a world opens: spread over the near side, on top of whatever is there. */
export function friendStarts(land: WorldLand, built: Brick[], count: number): Node[] {
  const all = [...land.land, ...built];
  const wet = new Set(land.water.map((s) => `${s.x},${s.y}`));
  const out: Node[] = [];
  // They gather near the middle, where the world opens, and spread further out only when it is full or wet there.
  for (let ring = 0; out.length < count && ring <= (land.size - PLATE) / 2; ring += 4) {
    const span = Math.min(land.size, PLATE + ring * 2);
    const from = Math.floor((land.size - span) / 2);
    for (let i = 0; out.length < count && i < span * span; i++) {
      const x = from + span - 1 - ((i * 5) % span);
      const y = from + ((i * 7 + 3 + Math.floor(i / span)) % span);
      const layer = heightAt(all, x, y);
      if ((layer > 0 || !wet.has(`${x},${y}`)) && !out.some((o) => o.x === x && o.y === y)) out.push({ x, y, layer });
    }
  }
  return out;
}

/** One friend takes one hop to a place next to him, or stays. `pick` is a number from 0 up to 1. */
export function wander(land: WorldLand, built: Brick[], at: Node, taken: Spot[], pick: number): Node {
  const floor = floorOf(land, built, taken, false, land.size);
  const options: Node[] = [];
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    for (const dl of hops()) {
      const next = { x: at.x + dx, y: at.y + dy, layer: at.layer + dl };
      if (next.layer >= 0 && floor(next.x, next.y, next.layer)) options.push(next);
    }
  }
  // Half the time he stays where he is and looks around.
  const n = Math.floor(pick * options.length * 2);
  return options[n] ?? at;
}
