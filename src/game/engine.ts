/**
 * Round generators for the choice games. Pure and seeded, so a level always plays the same
 * way and can be tested. Adding a game = adding a generator here.
 */
import { BRICK, type Brick } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

import type { GameKind, Round, Tier, TopCell, Visual } from './types';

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
  return { id: `g${counter++}`, x, y, z: z * BRICK, w, d, color };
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

/* ---------- School maths ---------- */

/** Taking away: the white studs are the ones that go. Then without the picture's help, then the missing number. */
function takeaway(r: Rng, tier: Tier): Round {
  const ca = r.pick(COLORS);
  const a = tier === 1 ? 3 + r.int(4) : 5 + r.int(6);
  const b = 1 + r.int(a - 1);
  if (tier === 3) {
    return { say: { key: 'game.say.takeMissing', params: { a, c: a - b } }, show: bricks(brick(0, 0, 0, a, 1, ca)), ...numberOptions(r, b) };
  }
  return {
    say: { key: 'game.say.takeaway', params: { a, b } },
    show: bricks(brick(0, 0, 0, a - b, 1, ca), brick(a - b, 0, 0, b, 1, 'white')),
    ...numberOptions(r, a - b),
  };
}

/** Rows of studs: two rows, then any rows as a multiplication, then picking the brick that shows it. */
function times(r: Rng, tier: Tier): Round {
  const ca = r.pick(COLORS);
  if (tier === 1) {
    const b = 1 + r.int(5);
    return { say: { key: 'game.say.rows', params: { a: 2, b } }, show: bricks(brick(0, 0, 0, b, 2, ca)), ...numberOptions(r, 2 * b) };
  }
  const a = 2 + r.int(2);
  const b = 2 + r.int(4);
  if (tier === 2) {
    return { say: { key: 'game.say.times', params: { a, b } }, show: bricks(brick(0, 0, 0, b, a, ca)), ...numberOptions(r, a * b) };
  }
  return {
    say: { key: 'game.say.timesPick', params: { a, b } },
    ...arrange(r, bricks(brick(0, 0, 0, b, a, ca)), [bricks(brick(0, 0, 0, b + 1, a, ca)), bricks(brick(0, 0, 0, b === 2 ? b + 2 : b - 1, a, ca))]),
  };
}

/** A brick with `k` of its `n` studs coloured. */
const part = (k: number, n: number, color: BrickColor): Visual =>
  bricks(...[k > 0 ? [brick(0, 0, 0, k, 2, color)] : [], k < n ? [brick(k, 0, 0, n - k, 2, 'white')] : []].flat());

/** Fractions: one half, one quarter, then the same amount in a different brick. */
function half(r: Rng, tier: Tier): Round {
  const ca = r.pick(COLORS);
  if (tier === 1) {
    const n = r.pick([2, 4, 6]);
    const wrong = n === 2 ? [part(2, 2, ca), part(0, 2, ca)] : [part(n / 2 - 1, n, ca), part(n / 2 + 1, n, ca)];
    return { say: { key: 'game.say.half', params: { a: ca } }, colorParams: ['a'], ...arrange(r, part(n / 2, n, ca), wrong) };
  }
  if (tier === 2) {
    const n = r.pick([4, 8]);
    return {
      say: { key: 'game.say.quarter', params: { a: ca } },
      colorParams: ['a'],
      ...arrange(r, part(n / 4, n, ca), [part(n / 2, n, ca), part((3 * n) / 4, n, ca)]),
    };
  }
  const n = r.pick([4, 6]);
  return {
    say: { key: 'game.say.sameAmount', params: { a: ca } },
    colorParams: ['a'],
    show: part(1, 2, ca),
    ...arrange(r, part(n / 2, n, ca), [part(n / 2 - 1, n, ca), part(n / 2 + 1, n, ca)]),
  };
}

/** Measuring: longest and shortest, "two studs longer", then how many small bricks make the long one. */
function measure(r: Rng, tier: Tier): Round {
  const [ca, cb, cc] = r.shuffle(COLORS);
  if (tier === 1) {
    const lengths = r.shuffle([1, 2, 3, 4, 6]).slice(0, 3);
    const longest = r.next() < 0.5;
    const target = longest ? Math.max(...lengths) : Math.min(...lengths);
    const options = lengths.map((w, i) => bricks(brick(0, 0, 0, w, 2, [ca, cb, cc][i])));
    return { say: { key: longest ? 'game.say.longest' : 'game.say.shortest' }, options, answer: lengths.indexOf(target) };
  }
  if (tier === 2) {
    const base = 1 + r.int(4);
    const n = 1 + r.int(2);
    const wrong = n === 1 ? [base, base + 2] : [base + 1, base + 3];
    return {
      say: { key: 'game.say.longer', params: { count: n } },
      show: bricks(brick(0, 0, 0, base, 2, ca)),
      ...arrange(r, bricks(brick(0, 0, 0, base + n, 2, cb)), wrong.map((w) => bricks(brick(0, 0, 0, w, 2, cb)))),
    };
  }
  const unit = r.pick([1, 2]);
  const k = 2 + r.int(3);
  return {
    say: { key: 'game.say.howManyFit' },
    show: bricks(brick(0, 0, 0, k * unit, 2, ca), brick(0, 3, 0, unit, 2, cb)),
    ...numberOptions(r, k),
  };
}

const top = (size: number, cells: TopCell[]): Visual => ({ type: 'top', size, cells });
const rect = (x0: number, y0: number, w: number, h: number, color: BrickColor): TopCell[] => {
  const out: TopCell[] = [];
  for (let x = x0; x < x0 + w; x++) for (let y = y0; y < y0 + h; y++) out.push({ x, y, color });
  return out;
};

/** Shapes seen from above: square or rectangle, a shape made of n studs, then counting an L or a T. */
function shape(r: Rng, tier: Tier): Round {
  const ca = r.pick(COLORS);
  const square = top(4, rect(1, 1, 2, 2, ca));
  const long = top(4, rect(0, 1, 4, 2, ca));
  const ell = top(4, [...rect(1, 0, 1, 3, ca), ...rect(2, 2, 1, 1, ca)]);
  if (tier === 1) {
    const wantSquare = r.next() < 0.5;
    return { say: { key: wantSquare ? 'game.say.square' : 'game.say.rectangle' }, ...arrange(r, wantSquare ? square : long, [wantSquare ? long : square, ell]) };
  }
  const shapes: TopCell[][] = r.shuffle([
    rect(1, 1, 2, 2, ca),
    rect(0, 1, 3, 2, ca),
    [...rect(0, 0, 1, 3, ca), ...rect(1, 2, 2, 1, ca)],
    [...rect(0, 0, 3, 1, ca), ...rect(1, 1, 1, 2, ca), ...rect(1, 3, 1, 1, ca)],
    rect(0, 0, 4, 2, ca),
    [...rect(0, 0, 3, 3, ca)],
    [...rect(0, 0, 4, 1, ca), ...rect(0, 1, 1, 2, ca), ...rect(3, 1, 1, 2, ca)],
  ]);
  if (tier === 2) {
    const picked: TopCell[][] = [];
    for (const s of shapes) if (picked.length < 3 && !picked.some((p) => p.length === s.length)) picked.push(s);
    const n = picked[0].length;
    return { say: { key: 'game.say.madeOf', params: { n } }, ...arrange(r, top(4, picked[0]), picked.slice(1).map((c) => top(4, c))) };
  }
  const s = shapes.find((c) => c.length !== 4 && c.length !== 9) ?? shapes[0];
  return { say: { key: 'game.say.count' }, show: top(4, s), ...numberOptions(r, s.length) };
}

/* ---------- Eyes and space ---------- */

/** A quarter turn of a small build around the vertical axis, moved back to the corner. */
function quarter(list: Brick[], turns: number): Brick[] {
  let out = list;
  for (let i = 0; i < turns; i++) out = out.map((b) => ({ ...b, x: -b.y - b.d, y: b.x, w: b.d, d: b.w }));
  const minX = Math.min(...out.map((b) => b.x));
  const minY = Math.min(...out.map((b) => b.y));
  return out.map((b) => ({ ...b, x: b.x - minX, y: b.y - minY }));
}

/** The same build, turned: against a different build, then against its mirror image, then in 3D. */
function rotate(r: Rng, tier: Tier): Round {
  const [a, b, c] = r.shuffle(COLORS);
  // An L seen from above; its mirror image can never be turned into it.
  const extra = tier === 3 ? [brick(2, 0, 1, 2, 2, c)] : [];
  const base = [brick(0, 0, 0, 4, 2, a), brick(0, 2, 0, 2, 2, b), ...extra];
  const mirror = [brick(0, 0, 0, 4, 2, a), brick(2, 2, 0, 2, 2, b), ...(tier === 3 ? [brick(0, 0, 1, 2, 2, c)] : [])];
  const stacked = [brick(0, 0, 0, 4, 2, a), brick(0, 0, 1, 2, 2, b)];
  const turns = r.shuffle([1, 2, 3]);
  const right = bricks(...quarter(base, turns[0]));
  const wrong =
    tier === 1
      ? [bricks(...quarter(stacked, turns[1])), bricks(...quarter([brick(0, 0, 0, 4, 2, b), brick(0, 2, 0, 2, 2, a)], turns[2]))]
      : tier === 2
        ? [bricks(...quarter(mirror, turns[1])), bricks(...quarter(stacked, turns[2]))]
        : [bricks(...quarter(mirror, turns[1])), bricks(...quarter(mirror, turns[2]))];
  return { say: { key: 'game.say.rotate' }, show: bricks(...base), ...arrange(r, right, wrong) };
}

const cellsKey = (cells: TopCell[]) =>
  cells
    .map((c) => `${c.x},${c.y},${c.color}`)
    .sort()
    .join('|');

/** The mirror picture of a pattern seen from above. */
function mirror(r: Rng, tier: Tier): Round {
  const size = tier === 1 ? 3 : 4;
  const count = tier === 1 ? 3 : tier === 2 ? 5 : 6;
  const [a, b] = r.shuffle(COLORS);
  for (;;) {
    const spots = r.shuffle(Array.from({ length: size * size }, (_, i) => i)).slice(0, count);
    const cells: TopCell[] = spots.map((i, n) => ({ x: i % size, y: Math.floor(i / size), color: tier > 1 && n % 2 ? b : a }));
    const flipLR = cells.map((c) => ({ ...c, x: size - 1 - c.x }));
    const flipUD = cells.map((c) => ({ ...c, y: size - 1 - c.y }));
    const turned = cells.map((c) => ({ ...c, x: size - 1 - c.y, y: c.x }));
    const wrong = tier === 3 ? [cells, flipUD, turned] : [cells, flipUD];
    const keys = [flipLR, ...wrong].map(cellsKey);
    if (new Set(keys).size !== keys.length) continue;
    return { say: { key: 'game.say.mirror' }, show: top(size, cells), ...arrange(r, top(size, flipLR), wrong.map((w) => top(size, w))) };
  }
}

/** What the plate looks like from straight above: only the top brick of each stud shows. */
function plan(list: Brick[], size: number): Visual {
  const cells: TopCell[] = [];
  for (let x = 0; x < size; x++) {
    for (let y = 0; y < size; y++) {
      const over = list.filter((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.d).sort((p, q) => q.z - p.z)[0];
      if (over) cells.push({ x, y, color: over.color });
    }
  }
  return top(size, cells);
}

/** From a 3D picture to the view from above. The wrong answers differ in colour or size, never only in direction. */
function topview(r: Rng, tier: Tier): Round {
  const [a, b, c] = r.shuffle(COLORS);
  if (tier === 1) {
    const model = [brick(0, 0, 0, 4, 2, a), brick(0, 2, 0, 2, 2, b)];
    const wrong = [[brick(0, 0, 0, 4, 2, b), brick(0, 2, 0, 2, 2, a)], [brick(0, 0, 0, 4, 2, a), brick(0, 2, 0, 4, 2, b)]];
    return { say: { key: 'game.say.topview' }, show: bricks(...model), ...arrange(r, plan(model, 4), wrong.map((w) => plan(w, 4))) };
  }
  if (tier === 2) {
    const model = [brick(0, 0, 0, 4, 2, a), brick(0, 2, 0, 2, 2, b), brick(2, 2, 0, 2, 2, c)];
    const wrong = [
      [brick(0, 0, 0, 4, 2, a), brick(0, 2, 0, 2, 2, c), brick(2, 2, 0, 2, 2, b)],
      [brick(0, 0, 0, 4, 2, a), brick(0, 2, 0, 4, 2, b)],
    ];
    return { say: { key: 'game.say.topview' }, show: bricks(...model), ...arrange(r, plan(model, 4), wrong.map((w) => plan(w, 4))) };
  }
  // A brick on top hides what is under it.
  const model = [brick(0, 0, 0, 4, 2, a), brick(0, 2, 0, 4, 2, b), brick(1, 1, 1, 2, 2, c)];
  const wrong = [
    [brick(0, 0, 0, 4, 2, a), brick(0, 2, 0, 4, 2, b)],
    [brick(0, 0, 0, 4, 2, a), brick(0, 2, 0, 4, 2, b), brick(0, 1, 1, 4, 2, c)],
    [brick(0, 0, 0, 4, 2, c), brick(0, 2, 0, 4, 2, b), brick(1, 1, 1, 2, 2, a)],
  ];
  return { say: { key: 'game.say.topview' }, show: bricks(...model), ...arrange(r, plan(model, 4), wrong.map((w) => plan(w, 4))) };
}

/** A wall with a gap: which brick fills it? By colour, then by the wall's pattern, then by size. */
function missing(r: Rng, tier: Tier): Round {
  const [a, b, c] = r.shuffle(COLORS);
  if (tier === 3) {
    const w = 1 + r.int(3);
    const wall = [brick(0, 0, 0, 4 + w, 2, a), brick(0, 0, 1, 2, 2, b), brick(2 + w, 0, 1, 2, 2, b), brick(0, 0, 2, 4 + w, 2, a)];
    const sizes = [1, 2, 3].filter((n) => n !== w);
    return { say: { key: 'game.say.gap' }, show: bricks(...wall), ...arrange(r, bricks(brick(0, 0, 0, w, 2, b)), sizes.map((n) => bricks(brick(0, 0, 0, n, 2, b)))) };
  }
  const gap = r.int(3);
  const topColor = (i: number) => (tier === 1 ? b : i % 2 ? c : b);
  const wall = [0, 1, 2].map((i) => brick(i * 2, 0, 0, 2, 2, a));
  for (let i = 0; i < 3; i++) if (i !== gap) wall.push(brick(i * 2, 0, 1, 2, 2, topColor(i)));
  const right = topColor(gap);
  const others = [a, b, c].filter((x) => x !== right);
  return {
    say: { key: 'game.say.gap' },
    show: bricks(...wall),
    ...arrange(r, bricks(brick(0, 0, 0, 2, 2, right)), tier === 1 ? [bricks(brick(0, 0, 0, 2, 2, others[0])), bricks(brick(0, 0, 0, 3, 2, right))] : others.map((x) => bricks(brick(0, 0, 0, 2, 2, x)))),
  };
}

type Side = 'left' | 'right' | 'above' | 'below';
const twoCells = (side: Side, a: BrickColor, b: BrickColor): Visual => {
  // "a is <side> of b", on a 3 x 3 grid.
  const spot: Record<Side, [TopCell, TopCell]> = {
    left: [{ x: 0, y: 1, color: a }, { x: 2, y: 1, color: b }],
    right: [{ x: 2, y: 1, color: a }, { x: 0, y: 1, color: b }],
    above: [{ x: 1, y: 0, color: a }, { x: 1, y: 2, color: b }],
    below: [{ x: 1, y: 2, color: a }, { x: 1, y: 0, color: b }],
  };
  return top(3, spot[side]);
};

/** Left and right, then the middle, then all four directions. Left stays left in every language. */
function where(r: Rng, tier: Tier): Round {
  const [a, b, c] = r.shuffle(COLORS);
  if (tier === 1) {
    const side = r.pick(['left', 'right'] as const);
    return {
      say: { key: `game.say.${side}`, params: { a, b } },
      colorParams: ['a', 'b'],
      ...arrange(r, twoCells(side, a, b), [twoCells(side === 'left' ? 'right' : 'left', a, b), twoCells('above', a, b)]),
    };
  }
  if (tier === 2) {
    const row = (l: BrickColor, m: BrickColor, rr: BrickColor) => top(3, [{ x: 0, y: 1, color: l }, { x: 1, y: 1, color: m }, { x: 2, y: 1, color: rr }]);
    return { say: { key: 'game.say.middle', params: { a } }, colorParams: ['a'], ...arrange(r, row(b, a, c), [row(a, b, c), row(b, c, a)]) };
  }
  const side = r.pick(['left', 'right', 'above', 'below'] as const);
  const rest = (['left', 'right', 'above', 'below'] as const).filter((s) => s !== side);
  return { say: { key: `game.say.${side}`, params: { a, b } }, colorParams: ['a', 'b'], ...arrange(r, twoCells(side, a, b), rest.map((s) => twoCells(s, a, b))) };
}

/* ---------- Planning ---------- */

/** A tower is built from the bottom: which brick first, which last, which comes right after another. */
function order(r: Rng, tier: Tier): Round {
  const colors = r.shuffle(COLORS).slice(0, tier === 3 ? 4 : 3);
  const widths = tier === 3 ? [4, 3, 2, 1] : [4, 2, 1];
  const tower = colors.map((color, z) => brick(0, 0, z, widths[z], 2, color));
  const single = (i: number) => bricks(brick(0, 0, 0, widths[i], 2, colors[i]));
  if (tier === 3) {
    const i = r.int(3);
    const wrong = [0, 1, 2, 3].filter((k) => k !== i + 1 && k !== i).slice(0, 2);
    return { say: { key: 'game.say.after', params: { a: colors[i] } }, colorParams: ['a'], show: bricks(...tower), ...arrange(r, single(i + 1), wrong.map(single)) };
  }
  const want = tier === 1 ? 0 : 2;
  return {
    say: { key: tier === 1 ? 'game.say.first' : 'game.say.last' },
    show: bricks(...tower),
    ...arrange(r, single(want), [0, 1, 2].filter((k) => k !== want).map(single)),
  };
}

/* ---------- Memory and words ---------- */

/** Look, it goes away, then pick what you saw: a small build, a row in order, a pattern on a plate. */
function recall(r: Rng, tier: Tier): Round {
  const [a, b, c] = r.shuffle(COLORS);
  const base = { say: { key: 'game.say.recall' } };
  if (tier === 1) {
    const stack = (low: BrickColor, high: BrickColor) => bricks(brick(0, 0, 0, 2, 2, low), brick(0, 0, 1, 2, 2, high));
    const right = stack(a, b);
    return { ...base, show: right, hideMs: 3000, ...arrange(r, stack(a, b), [stack(b, a), stack(a, c)]) };
  }
  if (tier === 2) {
    const row = (list: BrickColor[]) => bricks(...list.map((color, i) => brick(i * 2, 0, 0, 1, 2, color)));
    return { ...base, show: row([a, b, c]), hideMs: 3000, ...arrange(r, row([a, b, c]), [row([b, a, c]), row([a, c, b])]) };
  }
  const spots = r.shuffle(Array.from({ length: 9 }, (_, i) => i));
  const at = (list: number[]): TopCell[] => list.map((i, n) => ({ x: i % 3, y: Math.floor(i / 3), color: n % 2 ? b : a }));
  const seen = spots.slice(0, 4);
  // Each wrong answer moves one stud to an empty place.
  const wrong = [0, 1].map((k) => at(seen.map((s, i) => (i === k + 1 ? spots[4 + k] : s))));
  return { ...base, show: top(3, at(seen)), hideMs: 2500, ...arrange(r, top(3, at(seen)), wrong.map((w) => top(3, w))) };
}

/** Describing words: long and short, between, bottom and top. */
function word(r: Rng, tier: Tier): Round {
  const [a, b, c] = r.shuffle(COLORS);
  if (tier === 1) {
    const long = r.next() < 0.5;
    const one = (w: number, color: BrickColor) => bricks(brick(0, 0, 0, w, 2, color));
    return {
      say: { key: long ? 'game.say.longBrick' : 'game.say.shortBrick', params: { a } },
      colorParams: ['a'],
      ...arrange(r, one(long ? 4 : 1, a), [one(long ? 1 : 4, a), one(long ? 4 : 1, b)]),
    };
  }
  if (tier === 2) {
    const row = (l: BrickColor, m: BrickColor, rr: BrickColor) => bricks(brick(0, 0, 0, 2, 2, l), brick(2, 0, 0, 2, 2, m), brick(4, 0, 0, 2, 2, rr));
    return { say: { key: 'game.say.between', params: { a, b } }, colorParams: ['a', 'b'], ...arrange(r, row(b, a, b), [row(a, b, b), row(b, b, a), row(c, a, b)]) };
  }
  const tower = (low: BrickColor, mid: BrickColor, high: BrickColor) => bricks(brick(0, 0, 0, 2, 2, low), brick(0, 0, 1, 2, 2, mid), brick(0, 0, 2, 2, 2, high));
  return {
    say: { key: 'game.say.bottomTop', params: { a, b } },
    colorParams: ['a', 'b'],
    ...arrange(r, tower(a, c, b), [tower(b, c, a), tower(a, b, c), tower(c, a, b)]),
  };
}

const GENERATORS: Partial<Record<GameKind, (r: Rng, tier: Tier) => Round>> = {
  odd,
  count,
  listen,
  pattern,
  takeaway,
  times,
  half,
  measure,
  shape,
  rotate,
  mirror,
  topview,
  missing,
  where,
  order,
  recall,
  word,
};

/** The kinds played by tapping one of several pictures. */
export const CHOICE_KINDS = Object.keys(GENERATORS) as GameKind[];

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
      .filter((p) => p.z === b.z - BRICK && p.x < b.x + b.w && b.x < p.x + p.w && p.y < b.y + b.d && b.y < p.y + p.d)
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
