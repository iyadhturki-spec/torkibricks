/**
 * Challenge library. Every model here is original: none reproduces an official set or its
 * instructions (spec: trademark and copyright rules). Models work with any 2-stud-wide
 * building bricks.
 *
 * Coordinates are in studs. x runs to the right, y runs toward the viewer. `w` is the size along x,
 * `d` the size along y. Heights are counted in plates: `z` is where the bottom of a piece sits, and a
 * brick is three plates tall (BRICK). The models below are written in whole brick layers and converted.
 */
import type { BrickColor } from '@/design/tokens';

/** One brick is as tall as three plates. */
export const BRICK = 3;

export type PieceKind = 'brick' | 'plate' | 'tile' | 'slope' | 'round' | 'arch' | 'panel' | 'window' | 'door' | 'fence' | 'wheel';

export interface Brick {
  id: string;
  x: number;
  y: number;
  /** Bottom of the piece, in plates above the table. */
  z: number;
  w: number;
  d: number;
  color: BrickColor;
  /** Left out: an ordinary brick. */
  kind?: PieceKind;
  /** Slopes: the side the slope runs down to. 0 = towards +x, 1 = +y, 2 = -x, 3 = -y. */
  face?: 0 | 1 | 2 | 3;
}

const HEIGHTS: Record<PieceKind, number> = { brick: 3, plate: 1, tile: 1, slope: 3, round: 3, arch: 3, panel: 6, window: 6, door: 9, fence: 3, wheel: 3 };
/** Pieces with a smooth top: nothing can be pressed onto them. */
const SMOOTH: PieceKind[] = ['tile', 'slope', 'fence'];
/** Whether a piece has studs on top for the next piece to grip. */
export const hasStuds = (b: { kind?: PieceKind }) => !SMOOTH.includes(b.kind ?? 'brick');
/** How tall a piece is, in plates. */
export const heightOf = (b: { kind?: PieceKind }): number => HEIGHTS[b.kind ?? 'brick'];
/** Where the top of a piece is, in plates above the table. */
export const topOf = (b: { z: number; kind?: PieceKind }): number => b.z + heightOf(b);
/** Turn bricks written in whole brick layers into plate heights. */
export const fromLayers = <T extends { z: number }>(bricks: T[]): T[] => bricks.map((b) => ({ ...b, z: b.z * BRICK }));

export interface Challenge {
  id: string;
  level: 1 | 2 | 3;
  /** Translation key under `challenges.<id>`. */
  bricks: Brick[];
  /** Each step adds one or more bricks, by id, in build order. */
  steps: string[][];
}

type B = [x: number, y: number, z: number, w: number, d: number, color: BrickColor];

function model(id: string, level: 1 | 2 | 3, rows: B[], stepSizes?: number[]): Challenge {
  const bricks = rows.map(([x, y, z, w, d, color], i) => ({ id: `${id}-${i + 1}`, x, y, z: z * BRICK, w, d, color }));
  const sizes = stepSizes ?? bricks.map(() => 1);
  const steps: string[][] = [];
  let i = 0;
  for (const n of sizes) {
    steps.push(bricks.slice(i, i + n).map((b) => b.id));
    i += n;
  }
  if (i !== bricks.length) throw new Error(`Challenge ${id}: steps cover ${i} of ${bricks.length} bricks`);
  return { id, level, bricks, steps };
}

export const CHALLENGES: Challenge[] = [
  model('tower', 1, [
    [0, 0, 0, 4, 2, 'green'],
    [1, 0, 1, 2, 2, 'red'],
    [1, 0, 2, 2, 2, 'yellow'],
    [1, 0, 3, 2, 2, 'blue'],
    [1, 0, 4, 2, 1, 'white'],
  ]),
  model('stairs', 1, [
    [0, 0, 0, 4, 2, 'blue'],
    [0, 0, 1, 3, 2, 'yellow'],
    [0, 0, 2, 2, 2, 'red'],
    [0, 0, 3, 1, 2, 'green'],
  ]),
  model('tree', 1, [
    [1, 1, 0, 2, 2, 'brown'],
    [1, 1, 1, 2, 2, 'brown'],
    [0, 0, 2, 4, 4, 'green'],
    [1, 1, 3, 2, 2, 'green'],
    [0, 3, 3, 1, 1, 'red'],
  ]),
  model(
    'bridge',
    2,
    [
      [0, 0, 0, 2, 2, 'black'],
      [4, 0, 0, 2, 2, 'black'],
      [0, 0, 1, 2, 2, 'white'],
      [4, 0, 1, 2, 2, 'white'],
      [0, 0, 2, 6, 2, 'red'],
      [0, 0, 3, 1, 2, 'yellow'],
      [5, 0, 3, 1, 2, 'yellow'],
    ],
    [2, 2, 1, 2],
  ),
  model('boat', 2, [
    [1, 0, 0, 4, 2, 'red'],
    [0, 0, 1, 6, 2, 'white'],
    [2, 0, 2, 2, 2, 'blue'],
    [3, 0, 3, 1, 1, 'yellow'],
    [3, 0, 4, 1, 1, 'yellow'],
    [3, 0, 5, 2, 1, 'red'],
  ]),
  model(
    'camel',
    2,
    [
      [0, 0, 0, 1, 2, 'orange'],
      [4, 0, 0, 1, 2, 'orange'],
      [0, 0, 1, 1, 2, 'orange'],
      [4, 0, 1, 1, 2, 'orange'],
      [0, 0, 2, 6, 2, 'yellow'],
      [1, 0, 3, 2, 2, 'yellow'],
      [5, 0, 3, 1, 2, 'yellow'],
      [5, 0, 4, 1, 2, 'yellow'],
      [5, 0, 5, 2, 2, 'orange'],
    ],
    [2, 2, 1, 1, 1, 1, 1],
  ),
  model(
    'rocket',
    2,
    [
      [0, 1, 0, 1, 2, 'red'],
      [3, 1, 0, 1, 2, 'red'],
      [1, 1, 0, 2, 2, 'black'],
      [1, 1, 1, 2, 2, 'white'],
      [1, 1, 2, 2, 2, 'blue'],
      [1, 1, 3, 2, 2, 'white'],
      [1, 1, 4, 2, 2, 'red'],
      [1, 1, 5, 1, 1, 'yellow'],
    ],
    [1, 2, 1, 1, 1, 1, 1],
  ),
  model(
    'robot',
    3,
    [
      [0, 0, 0, 2, 2, 'black'],
      [4, 0, 0, 2, 2, 'black'],
      [0, 0, 1, 2, 2, 'blue'],
      [4, 0, 1, 2, 2, 'blue'],
      [0, 0, 2, 6, 2, 'yellow'],
      [1, 0, 3, 4, 2, 'red'],
      [0, 0, 3, 1, 2, 'blue'],
      [5, 0, 3, 1, 2, 'blue'],
      [0, 0, 4, 6, 2, 'red'],
      [2, 0, 5, 2, 2, 'white'],
      [2, 0, 6, 1, 1, 'yellow'],
    ],
    [2, 2, 1, 1, 2, 1, 1, 1],
  ),
  model(
    'lighthouse',
    3,
    [
      [0, 0, 0, 4, 4, 'green'],
      [1, 1, 1, 2, 2, 'red'],
      [1, 1, 2, 2, 2, 'white'],
      [1, 1, 3, 2, 2, 'red'],
      [1, 1, 4, 2, 2, 'white'],
      [0, 0, 5, 4, 4, 'black'],
      [1, 1, 6, 2, 2, 'yellow'],
      [1, 1, 7, 2, 2, 'red'],
      [1, 1, 8, 1, 1, 'red'],
    ],
  ),
  model(
    'house',
    3,
    [
      [0, 0, 0, 4, 1, 'yellow'],
      [0, 3, 0, 4, 1, 'yellow'],
      [0, 1, 0, 1, 2, 'yellow'],
      [3, 1, 0, 1, 2, 'yellow'],
      [0, 0, 1, 1, 4, 'white'],
      [3, 0, 1, 1, 4, 'white'],
      [1, 0, 1, 2, 1, 'blue'],
      [1, 3, 1, 2, 1, 'white'],
      [0, 0, 2, 4, 2, 'red'],
      [0, 2, 2, 4, 2, 'red'],
      [0, 0, 3, 1, 1, 'black'],
    ],
    [2, 2, 2, 2, 1, 1, 1],
  ),
  model('pyramid', 1, [
    [0, 0, 0, 6, 2, 'yellow'],
    [1, 0, 1, 4, 2, 'orange'],
    [2, 0, 2, 2, 2, 'yellow'],
    [2, 0, 3, 2, 1, 'orange'],
  ]),
  model('cactus', 1, [
    [1, 0, 0, 2, 2, 'orange'],
    [1, 0, 1, 2, 2, 'green'],
    [0, 0, 2, 4, 2, 'green'],
    [0, 0, 3, 1, 2, 'green'],
    [3, 0, 3, 1, 2, 'green'],
    [1, 0, 3, 2, 2, 'green'],
    [1, 0, 4, 2, 2, 'green'],
    [2, 0, 5, 1, 1, 'red'],
  ]),
  model(
    'police',
    2,
    [
      [1, 0, 0, 1, 2, 'black'],
      [4, 0, 0, 1, 2, 'black'],
      [0, 0, 1, 6, 2, 'white'],
      [1, 0, 2, 4, 2, 'blue'],
      [2, 0, 3, 1, 2, 'red'],
      [3, 0, 3, 1, 2, 'blue'],
    ],
    [2, 1, 1, 1, 1],
  ),
  model(
    'firetruck',
    2,
    [
      [1, 0, 0, 1, 2, 'black'],
      [4, 0, 0, 1, 2, 'black'],
      [0, 0, 1, 6, 2, 'red'],
      [0, 0, 2, 2, 2, 'white'],
      [2, 0, 2, 4, 2, 'red'],
      [0, 0, 3, 1, 2, 'blue'],
      [2, 0, 3, 4, 1, 'yellow'],
    ],
    [2, 1, 1, 1, 1, 1],
  ),
  model(
    'penguin',
    2,
    [
      [0, 0, 0, 1, 2, 'orange'],
      [3, 0, 0, 1, 2, 'orange'],
      [0, 0, 1, 4, 2, 'black'],
      [0, 0, 2, 1, 2, 'black'],
      [1, 0, 2, 2, 2, 'white'],
      [3, 0, 2, 1, 2, 'black'],
      [0, 0, 3, 4, 2, 'black'],
      [1, 0, 4, 2, 2, 'black'],
      [1, 0, 5, 1, 1, 'orange'],
    ],
    [2, 1, 1, 1, 1, 1, 1, 1],
  ),
  model(
    'duck',
    1,
    [
      [0, 0, 0, 4, 2, 'yellow'],
      [0, 0, 1, 1, 2, 'white'],
      [1, 0, 1, 2, 2, 'yellow'],
      [3, 0, 1, 1, 2, 'yellow'],
      [1, 0, 2, 2, 2, 'yellow'],
      [3, 0, 2, 1, 2, 'orange'],
    ],
  ),
  model(
    'igloo',
    2,
    [
      [0, 0, 0, 2, 2, 'white'],
      [4, 0, 0, 2, 2, 'white'],
      [0, 0, 1, 3, 2, 'white'],
      [3, 0, 1, 3, 2, 'white'],
      [1, 0, 2, 4, 2, 'white'],
      [2, 0, 3, 2, 2, 'blue'],
    ],
    [2, 2, 1, 1],
  ),
  model(
    'ambulance',
    2,
    [
      [1, 0, 0, 1, 2, 'black'],
      [4, 0, 0, 1, 2, 'black'],
      [0, 0, 1, 6, 2, 'white'],
      [0, 0, 2, 2, 2, 'blue'],
      [2, 0, 2, 4, 2, 'white'],
      [0, 0, 3, 1, 2, 'red'],
      [3, 0, 3, 2, 2, 'red'],
    ],
    [2, 1, 1, 1, 1, 1],
  ),
  model(
    'gorilla',
    2,
    [
      [0, 0, 0, 2, 2, 'black'],
      [4, 0, 0, 2, 2, 'black'],
      [0, 0, 1, 6, 2, 'black'],
      [0, 0, 2, 2, 2, 'black'],
      [2, 0, 2, 2, 2, 'white'],
      [4, 0, 2, 2, 2, 'black'],
      [1, 0, 3, 4, 2, 'black'],
      [2, 0, 4, 2, 2, 'black'],
    ],
    [2, 1, 1, 1, 1, 1, 1],
  ),
  model(
    'giraffe',
    3,
    [
      [0, 0, 0, 1, 2, 'yellow'],
      [3, 0, 0, 1, 2, 'yellow'],
      [0, 0, 1, 1, 2, 'yellow'],
      [3, 0, 1, 1, 2, 'yellow'],
      [0, 0, 2, 4, 2, 'yellow'],
      [3, 0, 3, 1, 2, 'orange'],
      [3, 0, 4, 1, 2, 'yellow'],
      [3, 0, 5, 1, 2, 'orange'],
      [3, 0, 6, 2, 2, 'yellow'],
    ],
    [2, 2, 1, 1, 1, 1, 1],
  ),
];

export function getChallenge(id: string): Challenge | undefined {
  return CHALLENGES.find((c) => c.id === id);
}

export function bricksUpTo(challenge: Challenge, step: number): { brick: Brick; isNew: boolean }[] {
  const byId = new Map(challenge.bricks.map((b) => [b.id, b]));
  const out: { brick: Brick; isNew: boolean }[] = [];
  challenge.steps.forEach((ids, i) => {
    if (i > step) return;
    for (const id of ids) {
      const brick = byId.get(id);
      if (brick) out.push({ brick, isNew: i === step });
    }
  });
  return out;
}

/** "2x4" style size label, always smaller number first, as builders say it. */
export function sizeLabel(brick: Brick): string {
  const a = Math.min(brick.w, brick.d);
  const b = Math.max(brick.w, brick.d);
  return `${a}x${b}`;
}

export interface Part {
  color: BrickColor;
  /** Short side, long side, in studs. */
  a: number;
  b: number;
  count: number;
}

/** The shopping list for a model or for one step: how many bricks of each colour and size, biggest first. */
export function partsList(bricks: Brick[]): Part[] {
  const parts: Part[] = [];
  for (const brick of bricks) {
    const a = Math.min(brick.w, brick.d);
    const b = Math.max(brick.w, brick.d);
    const same = parts.find((p) => p.color === brick.color && p.a === a && p.b === b);
    if (same) same.count++;
    else parts.push({ color: brick.color, a, b, count: 1 });
  }
  return parts.sort((p, q) => q.a * q.b - p.a * p.b || p.color.localeCompare(q.color));
}

/** Every brick must rest on the table or on another brick. Used by tests to vet new models. */
export function unsupportedBricks(challenge: Challenge): Brick[] {
  const placed: Brick[] = [];
  const bad: Brick[] = [];
  const byId = new Map(challenge.bricks.map((b) => [b.id, b]));
  for (const ids of challenge.steps) {
    const adding = ids.map((id) => byId.get(id)!).filter(Boolean);
    for (const b of adding) {
      if (b.z === 0) continue;
      const supported = placed.some(
        (p) => topOf(p) === b.z && p.x < b.x + b.w && b.x < p.x + p.w && p.y < b.y + b.d && b.y < p.y + p.d,
      );
      if (!supported) bad.push(b);
    }
    placed.push(...adding);
  }
  return bad;
}

/** Bricks may not occupy the same space. */
export function overlappingBricks(challenge: Challenge): [Brick, Brick][] {
  const out: [Brick, Brick][] = [];
  const bs = challenge.bricks;
  for (let i = 0; i < bs.length; i++) {
    for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i];
      const b = bs[j];
      if (a.z < topOf(b) && b.z < topOf(a) && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d) {
        out.push([a, b]);
      }
    }
  }
  return out;
}
