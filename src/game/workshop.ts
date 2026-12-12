/**
 * Torki's workshop: harder scenarios for skilled builders. Each one is data plus a pure checker,
 * so every scenario can be proven winnable by a test. Five types so far:
 * blueprint (build from three flat views), budget (reach a goal with few pieces), strong (walls
 * that hold together, arms that do not tip), pattern (carry on a rule, build with symmetry) and
 * memory (look, then build without the picture).
 */
import { BRICK, topOf, type Brick, type PieceKind } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

import { fills, matchedCount, matchesGoal } from './build3d';
import { filled, towerHeight, wallLength, type Progress } from './quests';

export type ShopType = 'blueprint' | 'budget' | 'strong' | 'pattern' | 'memory' | 'machine' | 'steps' | 'event';
export const SHOP_TYPES: ShopType[] = ['blueprint', 'budget', 'strong', 'pattern', 'memory', 'machine', 'steps', 'event'];
export type ShopLevel = 1 | 2 | 3;
/** A word for why a build is not there yet, shown kindly under the table. */
export type Why = 'tooMany' | 'weak' | 'tips' | 'colours' | 'left' | 'right';
export type Check = Progress & { why?: Why };

export interface Scenario {
  id: string;
  type: ShopType;
  level: ShopLevel;
  kinds: PieceKind[];
  colors: BrickColor[];
  sizes: [number, number][];
  /** Blueprint and memory: the model to match. */
  goal?: Brick[];
  /** Pattern: the start of the pattern, already on the table and fixed. */
  given?: Brick[];
  /** The most pieces the child may use. */
  limit?: number;
  /** Memory: how long the model is shown. */
  showMs?: number;
  /** Machine: the see-saw this challenge is about. */
  seesaw?: Seesaw;
  check: (built: Brick[]) => Check;
}

type Cells = Map<string, BrickColor>;

/** What a build looks like from above, from the front (the near side) and from the right side, each as a flat grid of colours. */
export function views(bricks: Brick[]): { top: Cells; front: Cells; side: Cells } {
  const top = new Map<string, { c: BrickColor; at: number }>();
  const front = new Map<string, { c: BrickColor; at: number }>();
  const side = new Map<string, { c: BrickColor; at: number }>();
  if (bricks.length === 0) return { top: new Map(), front: new Map(), side: new Map() };
  const x0 = Math.min(...bricks.map((b) => b.x));
  const y0 = Math.min(...bricks.map((b) => b.y));
  const y1 = Math.max(...bricks.map((b) => b.y + b.d));
  const see = (view: Map<string, { c: BrickColor; at: number }>, key: string, c: BrickColor, at: number) => {
    const old = view.get(key);
    if (!old || at > old.at) view.set(key, { c, at });
  };
  for (const b of bricks) {
    for (const f of fills(b)) {
      for (let z = f.from; z < f.to; z++) {
        // From above the highest piece shows; from the front the nearest (largest y); from the right the largest x.
        see(top, `${f.x - x0},${f.y - y0}`, b.color, z);
        see(front, `${f.x - x0},${z}`, b.color, f.y);
        // Seen from the right, the near side is on the left of the picture.
        see(side, `${y1 - 1 - f.y},${z}`, b.color, f.x);
      }
    }
  }
  const flat = (view: Map<string, { c: BrickColor; at: number }>): Cells => new Map([...view].map(([k, v]) => [k, v.c]));
  return { top: flat(top), front: flat(front), side: flat(side) };
}

const same = (a: Cells, b: Cells) => a.size === b.size && [...a].every(([k, c]) => b.get(k) === c);

/** The build turned a quarter on the table. */
const quarter = (bricks: Brick[]): Brick[] => bricks.map((b) => ({ ...b, x: -b.y - b.d, y: b.x, w: b.d, d: b.w }));

/** How many of the three views of a build match the model's, whichever way round the build stands on the table. */
export function viewsMatched(built: Brick[], goal: Brick[]): number {
  const want = views(goal);
  let best = 0;
  let turned = built;
  for (let i = 0; i < 4; i++) {
    const have = views(turned);
    best = Math.max(best, Number(same(have.top, want.top)) + Number(same(have.front, want.front)) + Number(same(have.side, want.side)));
    turned = quarter(turned);
  }
  return best;
}

/**
 * Joints that sit right above a joint in the layer below. A joint is where two pieces of one
 * layer meet end to end. A wall is strong when its joints are staggered, like a real brick wall.
 */
export function weakJoints(built: Brick[]): number {
  const jointsAt = (z: number) => {
    const out = new Set<string>();
    const layer = built.filter((b) => b.z === z);
    for (const a of layer) {
      for (const b of layer) {
        if (a === b) continue;
        if (a.x + a.w === b.x) for (let y = Math.max(a.y, b.y); y < Math.min(a.y + a.d, b.y + b.d); y++) out.add(`x${b.x},${y}`);
        if (a.y + a.d === b.y) for (let x = Math.max(a.x, b.x); x < Math.min(a.x + a.w, b.x + b.w); x++) out.add(`y${b.y},${x}`);
      }
    }
    return out;
  };
  let weak = 0;
  for (const z of new Set(built.map((b) => b.z))) {
    const above = jointsAt(z + BRICK);
    for (const j of jointsAt(z)) if (above.has(j)) weak++;
  }
  return weak;
}

/**
 * Balance: where the build stands on the table, how far it reaches out past that, and whether its
 * weight is still over its feet. Every plate of every stud weighs the same.
 */
export function balance(built: Brick[]): { reach: number; steady: boolean } {
  const feet = built.filter((b) => b.z === 0);
  if (feet.length === 0) return { reach: 0, steady: true };
  const fx0 = Math.min(...feet.map((b) => b.x));
  const fx1 = Math.max(...feet.map((b) => b.x + b.w));
  const fy0 = Math.min(...feet.map((b) => b.y));
  const fy1 = Math.max(...feet.map((b) => b.y + b.d));
  let weight = 0;
  let sx = 0;
  let sy = 0;
  let reach = 0;
  for (const b of built) {
    for (const f of fills(b)) {
      const w = f.to - f.from;
      weight += w;
      sx += (f.x + 0.5) * w;
      sy += (f.y + 0.5) * w;
      reach = Math.max(reach, fx0 - f.x, f.x + 1 - fx1, fy0 - f.y, f.y + 1 - fy1);
    }
  }
  const cx = sx / weight;
  const cy = sy / weight;
  return { reach, steady: cx >= fx0 && cx <= fx1 && cy >= fy0 && cy <= fy1 };
}

/** Studs seen from above that have a twin of the same colour and height both left-right and front-back, about the build's own middle. */
export function fourWay(built: Brick[]): { matched: number; total: number; colours: number } {
  const cells = filled(built);
  if (cells.size === 0) return { matched: 0, total: 0, colours: 0 };
  const xs = built.flatMap((b) => [b.x, b.x + b.w - 1]);
  const ys = built.flatMap((b) => [b.y, b.y + b.d - 1]);
  const mx = Math.min(...xs) + Math.max(...xs);
  const my = Math.min(...ys) + Math.max(...ys);
  let matched = 0;
  for (const [k, c] of cells) {
    const [x, y, z] = k.split(',').map(Number);
    if (cells.get(`${mx - x},${y},${z}`) === c && cells.get(`${x},${my - y},${z}`) === c) matched++;
  }
  return { matched: Math.floor(matched / BRICK), total: Math.ceil(cells.size / BRICK), colours: new Set(built.map((b) => b.color)).size };
}

/** A see-saw: a beam of studs from `from` to `to` (not counting `to`) along x, at rows `y` to `y + deep`, resting on a pivot under its middle. `top` is the height of the beam's studs. */
export interface Seesaw {
  from: number;
  to: number;
  y: number;
  deep: number;
  top: number;
}

/**
 * How a see-saw leans. Every plate of every stud above the beam pushes down with its weight times
 * its distance from the middle. Less than zero leans left (low x), more leans right, zero is level.
 */
export function lean(saw: Seesaw, loads: Brick[]): number {
  const mid = (saw.from + saw.to) / 2;
  let turn = 0;
  for (const b of loads) {
    for (const f of fills(b)) {
      if (f.x < saw.from || f.x >= saw.to || f.y < saw.y || f.y >= saw.y + saw.deep) continue;
      const weight = Math.max(0, f.to - Math.max(f.from, saw.top));
      turn += weight * (f.x + 0.5 - mid);
    }
  }
  return turn;
}

export type StepProblem = 'floats' | 'covered';
const overlap = (a: Brick, b: Brick) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d;

/**
 * Write the steps: may this piece of the model go on now? It needs the table or a placed piece
 * right under it, and nothing already above its place (a hand comes down from above).
 */
export function stepProblem(goal: Brick[], placed: string[], id: string): StepProblem | null {
  const piece = goal.find((b) => b.id === id);
  if (!piece) return 'floats';
  const there = goal.filter((b) => placed.includes(b.id));
  if (piece.z > 0 && !there.some((b) => overlap(b, piece) && topOf(b) === piece.z)) return 'floats';
  if (there.some((b) => overlap(b, piece) && b.z >= piece.z + 1)) return 'covered';
  return null;
}

/** Does this whole list of steps build the model, each piece in a place it can go? */
export function stepsWork(goal: Brick[], order: string[]): boolean {
  if (order.length !== goal.length || new Set(order).size !== goal.length) return false;
  return order.every((id, i) => stepProblem(goal, order.slice(0, i), id) === null);
}

/** A column of one colour, exactly `high` bricks tall, on every stud of a block. */
function columnIs(cells: Cells, x: number, y: number, w: number, d: number, high: number, c: BrickColor): boolean {
  for (let i = x; i < x + w; i++) {
    for (let j = y; j < y + d; j++) {
      for (let z = 0; z < high * BRICK; z++) if (cells.get(`${i},${j},${z}`) !== c) return false;
      if (cells.has(`${i},${j},${high * BRICK}`)) return false;
    }
  }
  return true;
}

const upTo = (now: number, goal: number, why?: Why): Check => ({ now: Math.min(now, goal), goal, done: now >= goal && !why, ...(why ? { why } : {}) });
let n = 0;
const p = (x: number, y: number, z: number, w: number, d: number, color: BrickColor, kind?: PieceKind, face?: Brick['face']): Brick => ({ id: `goal${n++}`, x, y, z, w, d, color, ...(kind ? { kind } : {}), ...(face !== undefined ? { face } : {}) });
const given = (list: Brick[]): Brick[] => list.map((b, i) => ({ ...b, id: `land:given${i}` }));

const BRICKS_ONLY: PieceKind[] = ['brick'];
const ALL_KINDS: PieceKind[] = ['brick', 'plate', 'tile', 'slope', 'round', 'arch', 'panel', 'window', 'door', 'fence'];
const BASIC: BrickColor[] = ['red', 'blue', 'yellow', 'green', 'white', 'orange'];
const SMALL: [number, number][] = [
  [1, 1],
  [1, 2],
  [2, 2],
  [2, 4],
];

const blueprint = (id: string, level: ShopLevel, goal: Brick[], kinds: PieceKind[], sizes: [number, number][]): Scenario => ({
  id,
  type: 'blueprint',
  level,
  kinds,
  colors: BASIC,
  sizes,
  goal,
  check: (b) => upTo(viewsMatched(b, goal), 3),
});
const memory = (id: string, level: ShopLevel, goal: Brick[], kinds: PieceKind[], showMs: number): Scenario => ({
  id,
  type: 'memory',
  level,
  kinds,
  colors: BASIC,
  sizes: SMALL,
  goal,
  showMs,
  check: (b) => ({ now: matchedCount(b, goal), goal: goal.length, done: matchesGoal(b, goal) }),
});
/** Pattern blocks stand in a row, two studs apart, along y = 5. */
const ROW_Y = 5;
/** The see-saw of every machine challenge: ten studs long, two deep, on a pivot in the middle of the table. */
export const SAW: Seesaw = { from: 1, to: 11, y: 5, deep: 2, top: 4 };
const sawParts = (loads: Brick[]): Brick[] => given([p(5, 5, 0, 2, 2, 'grey'), p(1, 5, 3, 10, 2, 'white', 'plate'), ...loads]);
const machine = (id: string, level: ShopLevel, loads: Brick[], kinds: PieceKind[], limit?: number): Scenario => {
  const parts = sawParts(loads);
  return {
    id,
    type: 'machine',
    level,
    kinds,
    colors: BASIC,
    sizes: [
      [1, 2],
      [2, 2],
    ],
    given: parts,
    seesaw: SAW,
    ...(limit ? { limit } : {}),
    check: (b) => {
      const turn = lean(SAW, [...parts, ...b]);
      const on = b.filter((k) => fills(k).some((f) => f.to > SAW.top && f.x >= SAW.from && f.x < SAW.to && f.y >= SAW.y && f.y < SAW.y + SAW.deep)).length;
      const why: Why | undefined = limit && b.length > limit ? 'tooMany' : turn < 0 ? 'left' : turn > 0 ? 'right' : undefined;
      return { now: on > 0 && !why ? 1 : 0, goal: 1, done: on > 0 && !why, ...(why ? { why } : {}) };
    },
  };
};
const steps = (id: string, level: ShopLevel, goal: Brick[]): Scenario => ({ id, type: 'steps', level, kinds: BRICKS_ONLY, colors: BASIC, sizes: [], goal, check: () => ({ now: 0, goal: goal.length, done: false }) });

const patternRow = (id: string, level: ShopLevel, look: { c: BrickColor; high: number }[], shown: number, total: number): Scenario => {
  const start = Array.from({ length: shown }, (_, i) => look[i % look.length]).flatMap((l, i) => Array.from({ length: l.high }, (_, k) => p(i * 2, ROW_Y, k * BRICK, 2, 2, l.c)));
  return {
    id,
    type: 'pattern',
    level,
    kinds: BRICKS_ONLY,
    colors: BASIC,
    sizes: [[2, 2]],
    given: given(start),
    check: (b) => {
      const cells = filled(b);
      let right = 0;
      for (let i = shown; i < total; i++) if (columnIs(cells, i * 2, ROW_Y, 2, 2, look[i % look.length].high, look[i % look.length].c)) right++;
      return upTo(right, total - shown);
    },
  };
};

export const SCENARIOS: Scenario[] = [
  // Blueprint: three flat views, one build.
  blueprint('bp-step', 1, [p(0, 0, 0, 2, 2, 'red'), p(2, 0, 0, 2, 2, 'blue'), p(2, 0, 3, 2, 2, 'yellow')], BRICKS_ONLY, [[2, 2]]),
  blueprint('bp-gate', 2, [p(0, 0, 0, 1, 1, 'blue'), p(0, 0, 3, 1, 1, 'blue'), p(3, 0, 0, 1, 1, 'blue'), p(3, 0, 3, 1, 1, 'blue'), p(0, 0, 6, 4, 1, 'yellow', 'arch'), p(1, 0, 9, 2, 1, 'red')], ['brick', 'arch'], [
    [1, 1],
    [1, 2],
  ]),
  blueprint('bp-corner', 3, [p(0, 0, 0, 4, 4, 'green', 'plate'), p(0, 0, 1, 2, 2, 'red'), p(2, 2, 1, 2, 2, 'blue'), p(0, 0, 4, 1, 1, 'yellow'), p(2, 2, 4, 2, 2, 'white', 'tile')], ['brick', 'plate', 'tile'], [
    [1, 1],
    [2, 2],
  ]),

  // Budget: the goal is easy with many pieces. Find the pieces that do more.
  { id: 'bg-tall', type: 'budget', level: 1, kinds: ALL_KINDS, colors: BASIC, sizes: SMALL, limit: 2, check: (b) => upTo(towerHeight(b), 4, b.length > 2 ? 'tooMany' : undefined) },
  { id: 'bg-wall', type: 'budget', level: 2, kinds: ALL_KINDS, colors: BASIC, sizes: SMALL.concat([[1, 4]]), limit: 4, check: (b) => upTo(wallLength(b, 3), 8, b.length > 4 ? 'tooMany' : undefined) },
  {
    id: 'bg-three',
    type: 'budget',
    level: 3,
    kinds: ALL_KINDS,
    colors: BASIC,
    sizes: SMALL,
    limit: 3,
    check: (b) => upTo(towerHeight(b), 7, b.length > 3 ? 'tooMany' : towerHeight(b) >= 7 && new Set(b.map((k) => k.color)).size < 3 ? 'colours' : undefined),
  },

  // Strong: a wall whose joints are staggered, and an arm that does not tip.
  {
    id: 'st-wall',
    type: 'strong',
    level: 1,
    kinds: BRICKS_ONLY,
    colors: BASIC,
    sizes: [
      [1, 1],
      [1, 2],
    ],
    check: (b) => upTo(wallLength(b, 2), 4, weakJoints(b) > 0 ? 'weak' : undefined),
  },
  {
    id: 'st-long',
    type: 'strong',
    level: 2,
    kinds: BRICKS_ONLY,
    colors: BASIC,
    sizes: [
      [1, 1],
      [1, 2],
      [1, 3],
    ],
    check: (b) => upTo(wallLength(b, 3), 6, weakJoints(b) > 0 ? 'weak' : undefined),
  },
  {
    id: 'st-crane',
    type: 'strong',
    level: 3,
    kinds: ['brick', 'plate'],
    colors: BASIC,
    sizes: SMALL.concat([[2, 6]]),
    limit: 10,
    check: (b) => {
      const { reach, steady } = balance(b);
      return upTo(reach, 6, b.length > 10 ? 'tooMany' : !steady ? 'tips' : undefined);
    },
  },

  // Pattern: carry on the rule, and build something that matches itself four ways.
  patternRow('pt-row', 1, [{ c: 'red', high: 1 }, { c: 'blue', high: 1 }], 3, 6),
  patternRow('pt-steps', 2, [{ c: 'red', high: 1 }, { c: 'blue', high: 2 }, { c: 'yellow', high: 3 }], 3, 6),
  {
    id: 'pt-star',
    type: 'pattern',
    level: 3,
    kinds: ['brick', 'plate', 'round'],
    colors: BASIC,
    sizes: SMALL,
    check: (b) => {
      const { matched, total, colours } = fourWay(b);
      const goal = Math.max(20, total);
      return { now: matched, goal, done: total >= 20 && matched === total && colours >= 3, ...(total >= 20 && matched === total && colours < 3 ? { why: 'colours' as const } : {}) };
    },
  },

  // Memory: look well, then build it without the picture.
  memory('mm-four', 1, [p(0, 0, 0, 4, 2, 'green'), p(0, 0, 3, 2, 2, 'red'), p(2, 0, 3, 2, 2, 'blue'), p(1, 0, 6, 2, 2, 'yellow')], BRICKS_ONLY, 6000),
  memory('mm-six', 2, [p(0, 0, 0, 4, 2, 'blue'), p(0, 0, 3, 2, 2, 'white'), p(2, 0, 3, 2, 2, 'white'), p(0, 0, 6, 4, 2, 'red', 'plate'), p(0, 0, 7, 2, 2, 'yellow'), p(2, 0, 7, 2, 2, 'orange', 'tile')], ['brick', 'plate', 'tile'], 6000),
  memory(
    'mm-eight',
    3,
    [p(0, 0, 0, 4, 2, 'green'), p(0, 2, 0, 4, 2, 'green'), p(0, 0, 3, 2, 2, 'red'), p(2, 2, 3, 2, 2, 'blue'), p(2, 0, 3, 2, 2, 'yellow', 'plate'), p(0, 2, 3, 2, 2, 'white', 'round'), p(0, 0, 6, 2, 2, 'orange', 'slope', 0), p(2, 2, 6, 1, 1, 'red')],
    ['brick', 'plate', 'round', 'slope'],
    5000,
  ),

  // Machines: a see-saw is level when weight times distance is the same on both sides.
  machine('mc-even', 1, [p(1, 5, 4, 2, 2, 'red')], ['brick']),
  // Two bricks near the middle: one brick far out holds them.
  machine('mc-far', 2, [p(3, 5, 4, 2, 2, 'blue'), p(3, 5, 7, 2, 2, 'blue')], ['brick'], 1),
  machine('mc-mixed', 3, [p(1, 5, 4, 2, 2, 'red'), p(3, 5, 4, 2, 2, 'yellow', 'plate')], ['brick', 'plate'], 2),

  // Write the steps: put the pieces in an order Torki can build.
  steps('ws-tower', 1, [p(0, 0, 0, 4, 2, 'green'), p(0, 0, 3, 2, 2, 'red'), p(2, 0, 3, 2, 2, 'blue'), p(1, 0, 6, 2, 2, 'yellow')]),
  steps('ws-gate', 2, [p(0, 0, 0, 1, 1, 'blue'), p(0, 0, 3, 1, 1, 'red'), p(3, 0, 0, 1, 1, 'blue'), p(3, 0, 3, 1, 1, 'red'), p(1, 0, 0, 2, 1, 'green', 'plate'), p(0, 0, 6, 4, 1, 'yellow', 'arch'), p(1, 0, 9, 2, 1, 'orange')]),
  steps('ws-table', 3, [
    p(0, 0, 0, 4, 4, 'green', 'plate'),
    p(0, 0, 1, 1, 1, 'blue'),
    p(3, 0, 1, 1, 1, 'blue'),
    p(0, 3, 1, 1, 1, 'blue'),
    p(3, 3, 1, 1, 1, 'blue'),
    p(1, 1, 1, 2, 2, 'red', 'plate'),
    p(1, 1, 2, 1, 1, 'yellow', 'plate'),
    p(0, 0, 4, 4, 4, 'white', 'plate'),
    p(1, 1, 5, 2, 2, 'orange'),
    p(1, 1, 8, 2, 2, 'red', 'tile'),
  ]),

  // Big events: the end of each chapter asks for several skills in one build.
  {
    // A strong wall, in two colours, with few pieces.
    id: 'ev-wall',
    type: 'event',
    level: 1,
    kinds: BRICKS_ONLY,
    colors: BASIC,
    sizes: [
      [1, 1],
      [1, 2],
      [1, 3],
    ],
    limit: 6,
    check: (b) => {
      const long = wallLength(b, 2);
      return upTo(long, 6, b.length > 6 ? 'tooMany' : weakJoints(b) > 0 ? 'weak' : long >= 6 && new Set(b.map((k) => k.color)).size < 2 ? 'colours' : undefined);
    },
  },
  {
    // A crane that is tall, reaches out, and stands.
    id: 'ev-crane',
    type: 'event',
    level: 2,
    kinds: ['brick', 'plate'],
    colors: BASIC,
    sizes: SMALL.concat([[2, 6]]),
    limit: 6,
    check: (b) => {
      const { reach, steady } = balance(b);
      return upTo(Math.min(reach, 4) + Math.min(towerHeight(b), 4), 8, b.length > 6 ? 'tooMany' : !steady ? 'tips' : undefined);
    },
  },
  {
    // A monument: the same from all four sides, three bricks tall, three colours.
    id: 'ev-monument',
    type: 'event',
    level: 3,
    kinds: ['brick', 'plate', 'round'],
    colors: BASIC,
    sizes: SMALL,
    limit: 14,
    check: (b) => {
      const { matched, total, colours } = fourWay(b);
      const whole = total >= 24 && matched === total && towerHeight(b) >= 3;
      const why: Why | undefined = b.length > 14 ? 'tooMany' : whole && colours < 3 ? 'colours' : undefined;
      return { now: Math.min(matched, 24) + Math.min(towerHeight(b), 3), goal: 27, done: whole && !why, ...(why ? { why } : {}) };
    },
  },
];

export const getScenario = (id: string) => SCENARIOS.find((s) => s.id === id);

/** Stars for a win: three, or fewer when the memory picture was looked at again. */
export const shopStars = (peeks: number): 1 | 2 | 3 => (peeks <= 0 ? 3 : peeks === 1 ? 2 : 1);

/** The scenario to try next in each type: the first one not yet won. Nothing is ever locked. */
export function suggested(stars: Record<string, number>): string[] {
  return SHOP_TYPES.map((type) => SCENARIOS.filter((s) => s.type === type).find((s) => !stars[`shop-${s.id}`])?.id).filter((id): id is string => Boolean(id));
}

