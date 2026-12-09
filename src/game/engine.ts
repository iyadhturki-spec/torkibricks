/**
 * Round generators for the choice games. Pure and seeded, so a level always plays the same
 * way and can be tested. Adding a game = adding a generator here.
 */
import type { Brick } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

import type { GameKind, Round, Tier, Visual } from './types';

export const ROUNDS_PER_LEVEL = 5;
const COLORS: BrickColor[] = ['red', 'blue', 'yellow', 'green', 'orange', 'purple'];

/** Small deterministic random generator (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (n: number) => Math.floor(next() * n);
  const pick = <T,>(xs: readonly T[]): T => xs[int(xs.length)];
  const shuffle = <T,>(xs: readonly T[]): T[] => {
    const out = [...xs];
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return { next, int, pick, shuffle };
}
type Rng = ReturnType<typeof rng>;

export function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

let counter = 0;
export function brick(x: number, y: number, z: number, w: number, d: number, color: BrickColor): Brick {
  return { id: `g${counter++}`, x, y, z, w, d, color };
}
const bricks = (...list: Brick[]): Visual => ({ type: 'bricks', bricks: list });
const num = (value: number): Visual => ({ type: 'number', value });

/** Put the right answer among the wrong ones, in a random place. */
function arrange(r: Rng, right: Visual, wrong: Visual[]): { options: Visual[]; answer: number } {
  const answer = r.int(wrong.length + 1);
  const options = [...wrong];
  options.splice(answer, 0, right);
  return { options, answer };
}

function numberOptions(r: Rng, right: number): { options: Visual[]; answer: number } {
  const near = r.shuffle([right - 2, right - 1, right + 1, right + 2].filter((n) => n > 0)).slice(0, 2);
  const sorted = [right, ...near].sort((a, b) => a - b);
  return { options: sorted.map(num), answer: sorted.indexOf(right) };
}

/** Three the same and one different: by colour, then by size, then by how two bricks sit. */
function odd(r: Rng, tier: Tier): Round {
  const [a, b] = r.shuffle(COLORS);
  let same: () => Visual;
  let different: Visual;
  if (tier === 1) {
    same = () => bricks(brick(0, 0, 0, 2, 2, a));
    different = bricks(brick(0, 0, 0, 2, 2, b));
  } else if (tier === 2) {
    const w = r.pick([2, 3]);
    same = () => bricks(brick(0, 0, 0, w, 2, a));
    different = bricks(brick(0, 0, 0, w + 1, 2, a));
  } else {
    const shift = r.pick([0, 2]);
    same = () => bricks(brick(0, 0, 0, 4, 2, a), brick(shift, 0, 1, 2, 2, b));
    different = bricks(brick(0, 0, 0, 4, 2, a), brick(shift === 0 ? 2 : 0, 0, 1, 2, 2, b));
  }
  return { say: { key: 'game.say.odd' }, ...arrange(r, different, [same(), same(), same()]) };
}

/** Count studs, then add two bricks, then find the missing part. */
function count(r: Rng, tier: Tier): Round {
  const [ca, cb] = r.shuffle(COLORS);
  if (tier === 1) {
    const w = 1 + r.int(4);
    const d = r.pick([1, 2]);
    return { say: { key: 'game.say.count' }, show: bricks(brick(0, 0, 0, w, d, ca)), ...numberOptions(r, w * d) };
  }
  if (tier === 2) {
    const a = 1 + r.int(4);
    const b = 1 + r.int(4);
    return {
      say: { key: 'game.say.add', params: { a, b } },
      show: bricks(brick(0, 0, 0, a, 1, ca), brick(a + 1, 0, 0, b, 1, cb)),
      ...numberOptions(r, a + b),
    };
  }
  const total = 5 + r.int(4);
  const a = 1 + r.int(total - 2);
  const missing = total - a;
  const wrong = r.shuffle([missing - 1, missing + 1, missing + 2].filter((n) => n > 0 && n <= 8)).slice(0, 2);
  return {
    say: { key: 'game.say.missing', params: { a, total } },
    show: bricks(brick(0, 0, 0, a, 1, ca)),
    ...arrange(r, bricks(brick(0, 0, 0, missing, 1, cb)), wrong.map((n) => bricks(brick(0, 0, 0, n, 1, cb)))),
  };
}

type Relation = 'onTop' | 'under' | 'nextTo';
function pair(relation: Relation, a: BrickColor, b: BrickColor): Visual {
  // "a is <relation> b"
  if (relation === 'onTop') return bricks(brick(0, 0, 0, 2, 2, b), brick(0, 0, 1, 2, 2, a));
  if (relation === 'under') return bricks(brick(0, 0, 0, 2, 2, a), brick(0, 0, 1, 2, 2, b));
  return bricks(brick(0, 0, 0, 2, 2, a), brick(3, 0, 0, 2, 2, b));
}

/** Follow a spoken instruction about colour and position. */
function listen(r: Rng, tier: Tier): Round {
  const [a, b, c] = r.shuffle(COLORS);
  const relation: Relation = tier === 1 ? 'onTop' : r.pick(['onTop', 'under', 'nextTo'] as const);
  const right = pair(relation, a, b);
  const wrong =
    tier === 1
      ? [pair('nextTo', a, b), pair('onTop', b, a)]
      : tier === 2
        ? [pair(relation === 'nextTo' ? 'onTop' : 'nextTo', a, b), pair(relation === 'onTop' ? 'under' : relation === 'under' ? 'onTop' : 'under', a, b)]
        : [pair(relation, a, c), pair(relation === 'onTop' ? 'under' : 'onTop', a, b), pair(relation, c, b)];
  return {
    say: { key: `game.say.${relation}`, params: { a, b } },
    colorParams: ['a', 'b'],
    ...arrange(r, right, wrong),
  };
}

/** What comes next in a row of bricks. */
function pattern(r: Rng, tier: Tier): Round {
  const [a, b, c] = r.shuffle(COLORS);
  const one = (x: number, color: BrickColor, w = 1) => brick(x, 0, 0, w, 2, color);
  if (tier === 3) {
    // Growing sizes: 1, 2, 3, ?
    const row = [one(0, a, 1), one(2, a, 2), one(5, a, 3)];
    return {
      say: { key: 'game.say.pattern' },
      show: bricks(...row),
      ...arrange(r, bricks(one(0, a, 4)), [bricks(one(0, a, 3)), bricks(one(0, a, 2))]),
    };
  }
  const unit = tier === 1 ? [a, b] : r.pick([[a, a, b], [a, b, c], [a, b, b]]);
  const shown = tier === 1 ? 5 : 6;
  const row = Array.from({ length: shown }, (_, i) => one(i * 2, unit[i % unit.length]));
  const next = unit[shown % unit.length];
  const others = [...new Set([a, b, c])].filter((x) => x !== next).slice(0, 2);
  return {
    say: { key: 'game.say.pattern' },
    show: bricks(...row),
    ...arrange(r, bricks(one(0, next)), others.map((x) => bricks(one(0, x)))),
  };
}

const GENERATORS: Partial<Record<GameKind, (r: Rng, tier: Tier) => Round>> = { odd, count, listen, pattern };

export function makeRounds(kind: GameKind, tier: Tier, levelId: string, n = ROUNDS_PER_LEVEL): Round[] {
  const make = GENERATORS[kind];
  if (!make) return [];
  const r = rng(seedOf(levelId));
  return Array.from({ length: n }, () => make(r, tier));
}

/* ---------- Build games (copy, flash) ---------- */

export interface Spec {
  color: BrickColor;
  /** Short side, long side. */
  a: number;
  b: number;
}
export const specOf = (b: Brick): Spec => ({ color: b.color, a: Math.min(b.w, b.d), b: Math.max(b.w, b.d) });
export const sameSpec = (x: Spec, y: Spec) => x.color === y.color && x.a === y.a && x.b === y.b;
export const specBrick = (s: Spec): Brick => brick(0, 0, 0, s.b, s.a, s.color);

/** Bricks that could be placed now: everything underneath them is already there. */
export function placeable(model: Brick[], placed: Set<string>): Brick[] {
  return model.filter((b) => {
    if (placed.has(b.id)) return false;
    if (b.z === 0) return true;
    return model
      .filter((p) => p.z === b.z - 1 && p.x < b.x + b.w && b.x < p.x + p.w && p.y < b.y + b.d && b.y < p.y + p.d)
      .every((p) => placed.has(p.id));
  });
}

/** Real brick lengths only, so look-alikes are bricks a child knows. */
const BIGGER: Record<number, number> = { 1: 2, 2: 4, 3: 2, 4: 6, 6: 4 };
const OTHER: Record<number, number> = { 1: 3, 2: 3, 3: 4, 4: 3, 6: 3 };

/** The choices offered for the next brick: the right one and look-alikes. */
export function tray(model: Brick[], placed: Set<string>, guided: boolean, seed: number): Spec[] {
  const open = placeable(model, placed);
  if (open.length === 0) return [];
  const r = rng(seed + placed.size * 97);
  const accepted = guided ? [specOf(open[0])] : open.map(specOf);
  const right = accepted[0];
  const out: Spec[] = [right];
  const add = (s: Spec) => {
    if (out.length < 4 && s.b >= s.a && !out.some((o) => sameSpec(o, s)) && !accepted.some((o) => sameSpec(o, s))) out.push(s);
  };
  const otherColors = r.shuffle(COLORS.filter((c) => c !== right.color));
  add({ ...right, color: otherColors[0] });
  add({ ...right, b: BIGGER[right.b] ?? right.b + 1 });
  add({ ...right, color: otherColors[1], b: OTHER[right.b] ?? right.b + 2 });
  add({ ...right, color: otherColors[2] });
  add({ ...right, color: otherColors[3] });
  return r.shuffle(out);
}

/** Try a choice. Returns the brick it places, or null when it fits nowhere. */
export function tryPlace(model: Brick[], placed: Set<string>, guided: boolean, choice: Spec): Brick | null {
  const open = placeable(model, placed);
  const pool = guided ? open.slice(0, 1) : open;
  return pool.find((b) => sameSpec(specOf(b), choice)) ?? null;
}

export function starsFor(mistakes: number): 1 | 2 | 3 {
  return mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
}
