/**
 * Rescue missions. Unlike a story scene, a mission is alive: a little friend walks by himself,
 * rocks roll and carts drive, and the child builds, blocks or moves parts while it all happens.
 * Missions are data; `step` moves everything one beat forward and is the only rule.
 */
import { BRICK, fromLayers, type Brick } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

import { PLATE } from './build3d';
import { floorOf, heightAt, hops, type Node, type Spot, type StoryWorld } from './story';

export type FriendHat = 'duck' | 'monkey' | 'penguin' | 'cat' | 'rabbit' | 'torki' | 'gorilla';
export interface Look {
  tint: BrickColor;
  hat: FriendHat;
}

export interface Mission {
  id: string;
  scenery: StoryWorld;
  land: Brick[];
  water: Spot[];
  /** The friends who walk by themselves, and who waits for them at home. */
  walkers: { look: Look; from: Spot; swims?: boolean; climbs?: number }[];
  home: Spot;
  homeLook: Look;
  /** Stars to pick up on the way: a friend goes for the nearest one he can reach first. */
  gems?: Spot[];
  /** Things that move along a fixed track, one cell every `every` beats once `delay` beats have passed. A brick in the way stops them. */
  chasers?: { kind: 'rock' | 'car'; track: Spot[]; delay: number; every?: number; leaves?: boolean; loops?: boolean }[];
  /** Friends never step onto a road while something still rolls down it: they wait at the side. No bumps, but no way through either. */
  careful?: boolean;
  /** Parts that already lie on the table and can be moved. */
  loose?: Brick[];
  colors: BrickColor[];
  /** No sizes: nothing new can be added, only the loose parts can be moved. */
  sizes: [number, number][];
  /** The most bricks the child may add. */
  limit?: number;
  /** Bricks for full stars. */
  par?: number;
  /** Seconds for full stars. */
  gold?: number;
  /** Starts by itself after a short countdown; otherwise the child plans first and taps Go. */
  auto?: boolean;
  /** Milliseconds per beat. */
  beat: number;
}

const block = (id: string, x: number, y: number, z: number, w: number, d: number, color: BrickColor): Brick => ({ id: `land:${id}`, x, y, z: z * BRICK, w, d, color });
const line = (x0: number, y0: number, x1: number, y1: number): Spot[] => {
  const out: Spot[] = [];
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) out.push({ x: x0 + Math.sign(x1 - x0) * i, y: y0 + Math.sign(y1 - y0) * i });
  return out;
};
/** Open water everywhere the ground layer has no land. */
const sea = (land: Brick[]): Spot[] => {
  const out: Spot[] = [];
  for (let x = 0; x < PLATE; x++) for (let y = 0; y < PLATE; y++) if (heightAt(land.filter((b) => b.z === 0), x, y) === 0) out.push({ x, y });
  return out;
};
const withSea = <T extends { land: Brick[] }>(m: T): T & { water: Spot[] } => ({ ...m, water: sea(m.land) });

export const MISSIONS: Mission[] = [
  withSea({
    // A first taste: the duckling is already walking. Build the bridge before he gets to the water.
    id: 'duckling',
    scenery: 'pond',
    land: [block('d1', 0, 0, 0, 5, 12, 'green'), block('d2', 7, 0, 0, 5, 12, 'green')],
    walkers: [{ look: { tint: 'yellow', hat: 'duck' }, from: { x: 10, y: 6 } }],
    home: { x: 1, y: 6 },
    homeLook: { tint: 'white', hat: 'duck' },
    colors: ['red', 'orange', 'blue'],
    sizes: [
      [2, 2],
      [2, 4],
    ],
    gold: 20,
    auto: true,
    beat: 850,
  }),
  withSea({
    // Two rocks roll down the causeway behind the little monkey. Bridge the gap in time, or put a brick in their way.
    id: 'boulder',
    scenery: 'jungle',
    land: [block('b1', 0, 0, 0, 2, 12, 'green'), block('b2', 2, 5, 0, 2, 2, 'brown'), block('b3', 6, 5, 0, 6, 2, 'brown')],
    walkers: [{ look: { tint: 'brown', hat: 'monkey' }, from: { x: 8, y: 5 } }],
    home: { x: 0, y: 5 },
    homeLook: { tint: 'brown', hat: 'monkey' },
    chasers: [
      { kind: 'rock', track: line(11, 5, 2, 5), delay: 4 },
      { kind: 'rock', track: line(11, 6, 2, 6), delay: 4 },
    ],
    colors: ['yellow', 'orange', 'red'],
    sizes: [
      [1, 2],
      [2, 2],
    ],
    gold: 25,
    auto: true,
    beat: 900,
  }),
  withSea({
    // Plan first: three stars lie about, one high on a ledge and one over the water. Only three bricks.
    id: 'gems',
    scenery: 'journey',
    land: [block('g1', 5, 0, 0, 7, 12, 'green'), block('g2', 0, 0, 0, 3, 12, 'green'), block('g3', 9, 0, 1, 3, 3, 'brown'), block('g4', 9, 0, 2, 3, 3, 'green')],
    walkers: [{ look: { tint: 'blue', hat: 'torki' }, from: { x: 10, y: 9 } }],
    home: { x: 1, y: 9 },
    homeLook: { tint: 'yellow', hat: 'rabbit' },
    gems: [
      { x: 6, y: 10 },
      { x: 10, y: 1 },
      { x: 1, y: 2 },
    ],
    colors: ['blue', 'purple', 'white'],
    sizes: [
      [1, 2],
      [2, 2],
    ],
    limit: 3,
    par: 2,
    beat: 600,
  }),
  withSea({
    // Nothing new to add: the two crates stand in the wrong place. One must become a bridge, one a step.
    id: 'crates',
    scenery: 'rescue',
    land: [block('c1', 0, 0, 0, 5, 12, 'green'), block('c2', 7, 0, 0, 5, 12, 'green'), block('c3', 0, 0, 1, 3, 12, 'brown'), block('c4', 0, 0, 2, 3, 12, 'green')],
    walkers: [{ look: { tint: 'white', hat: 'rabbit' }, from: { x: 10, y: 3 } }],
    home: { x: 1, y: 6 },
    homeLook: { tint: 'white', hat: 'rabbit' },
    loose: fromLayers([
      { id: 'crate1', x: 9, y: 9, z: 1, w: 2, d: 2, color: 'orange' as const },
      { id: 'crate2', x: 9, y: 9, z: 2, w: 2, d: 2, color: 'yellow' as const },
    ]),
    colors: ['orange'],
    sizes: [],
    beat: 600,
  }),
  {
    // Two carts are coming down the road and the kitten is about to cross. Block the road: one long brick can stop both.
    id: 'road',
    scenery: 'rescue',
    land: [block('r1', 0, 0, 0, 5, 12, 'green'), block('r2', 5, 0, 0, 2, 12, 'black'), block('r3', 7, 0, 0, 5, 12, 'green')],
    water: [],
    walkers: [{ look: { tint: 'orange', hat: 'cat' }, from: { x: 10, y: 6 } }],
    home: { x: 1, y: 6 },
    homeLook: { tint: 'orange', hat: 'cat' },
    chasers: [
      { kind: 'car', track: line(6, 1, 6, 11), delay: 0, leaves: true },
      { kind: 'car', track: line(5, 11, 5, 0), delay: 1, leaves: true },
    ],
    colors: ['red', 'yellow', 'white'],
    sizes: [
      [1, 2],
      [2, 2],
      [2, 4],
    ],
    par: 1,
    gold: 20,
    auto: true,
    beat: 900,
  },
  withSea({
    // Two ducklings, two islands that lead nowhere, and only two bricks: they must share one way home.
    id: 'twins',
    scenery: 'pond',
    land: [block('t1', 0, 0, 0, 4, 12, 'green'), block('t2', 6, 0, 0, 2, 5, 'green'), block('t3', 6, 8, 0, 2, 4, 'green'), block('t4', 10, 0, 0, 2, 12, 'green')],
    walkers: [
      { look: { tint: 'yellow', hat: 'duck' }, from: { x: 11, y: 2 } },
      { look: { tint: 'orange', hat: 'duck' }, from: { x: 11, y: 10 } },
    ],
    home: { x: 1, y: 6 },
    homeLook: { tint: 'white', hat: 'duck' },
    gems: [{ x: 6, y: 1 }],
    colors: ['red', 'blue', 'white'],
    sizes: [
      [2, 2],
      [2, 4],
    ],
    limit: 2,
    beat: 600,
  }),
  withSea({
    // Everything at once: two gaps, two stars, and the rocks start right behind the monkey.
    id: 'rapids',
    scenery: 'jungle',
    land: [block('p1', 0, 0, 0, 2, 12, 'green'), block('p2', 2, 5, 0, 1, 2, 'brown'), block('p3', 5, 5, 0, 3, 2, 'brown'), block('p4', 10, 5, 0, 2, 2, 'brown')],
    walkers: [{ look: { tint: 'brown', hat: 'monkey' }, from: { x: 10, y: 5 } }],
    home: { x: 0, y: 5 },
    homeLook: { tint: 'black', hat: 'monkey' },
    gems: [
      { x: 6, y: 6 },
      { x: 1, y: 9 },
    ],
    chasers: [
      { kind: 'rock', track: line(11, 5, 2, 5), delay: 7 },
      { kind: 'rock', track: line(11, 6, 2, 6), delay: 7 },
    ],
    colors: ['yellow', 'orange', 'red'],
    sizes: [
      [1, 2],
      [2, 2],
    ],
    gold: 35,
    auto: true,
    beat: 900,
  }),
];

/** A stream of rocks down one track, one behind the other with a free cell between: nobody gets across until a brick stops them. */
const stream = (track: Spot[], count: number): NonNullable<Mission['chasers']> => Array.from({ length: count }, (_, i) => ({ kind: 'rock' as const, track, delay: i * 2, loops: true }));

/**
 * Relay rescues, played from Torki's workshop: friends with different abilities share one table.
 * The duck swims, the monkey climbs two bricks at once, Torki does neither. Few bricks, so the
 * plan must use what each friend can already do.
 */
export const RELAYS: Mission[] = [
  withSea({
    // The duck swims home by herself. Only Torki needs the bridge, and one long brick is all there is.
    id: 'relay-pond',
    scenery: 'pond',
    land: [block('r1', 0, 0, 0, 4, 12, 'green'), block('r2', 8, 0, 0, 4, 12, 'green')],
    walkers: [
      { look: { tint: 'yellow', hat: 'duck' }, from: { x: 10, y: 3 }, swims: true },
      { look: { tint: 'blue', hat: 'torki' }, from: { x: 10, y: 8 } },
    ],
    home: { x: 1, y: 6 },
    homeLook: { tint: 'white', hat: 'duck' },
    colors: ['red', 'orange', 'blue'],
    sizes: [
      [2, 2],
      [2, 4],
    ],
    limit: 1,
    beat: 600,
  }),
  withSea({
    // Home is two bricks up and rocks roll across the way. Two bricks can do it; one long brick, laid over the rocks' road as a step, does it all.
    id: 'relay-ledge',
    scenery: 'jungle',
    land: [block('l1', 0, 0, 0, 12, 12, 'green'), block('l2', 0, 0, 1, 3, 12, 'brown'), block('l3', 0, 0, 2, 3, 12, 'green')],
    walkers: [
      { look: { tint: 'brown', hat: 'monkey' }, from: { x: 10, y: 4 }, climbs: 2 },
      { look: { tint: 'blue', hat: 'torki' }, from: { x: 10, y: 8 } },
    ],
    home: { x: 1, y: 6 },
    homeLook: { tint: 'black', hat: 'monkey' },
    chasers: stream(line(5, 0, 5, 11), 6),
    careful: true,
    colors: ['yellow', 'orange', 'red'],
    sizes: [
      [1, 2],
      [2, 2],
      [2, 4],
    ],
    limit: 2,
    par: 1,
    beat: 600,
  }),
  withSea({
    // Three friends, two stars. One star is on a rock in the water (the duck's), one is up high (the monkey's).
    id: 'relay-three',
    scenery: 'pond',
    land: [
      block('h1', 0, 0, 0, 5, 12, 'green'),
      block('h2', 9, 0, 0, 3, 12, 'green'),
      block('h3', 6, 1, 0, 1, 1, 'grey'),
      block('h4', 0, 9, 1, 2, 3, 'brown'),
      block('h5', 0, 9, 2, 2, 3, 'green'),
    ],
    walkers: [
      { look: { tint: 'yellow', hat: 'duck' }, from: { x: 10, y: 2 }, swims: true },
      { look: { tint: 'brown', hat: 'monkey' }, from: { x: 10, y: 6 }, climbs: 2 },
      { look: { tint: 'blue', hat: 'torki' }, from: { x: 10, y: 9 } },
    ],
    home: { x: 1, y: 4 },
    homeLook: { tint: 'white', hat: 'rabbit' },
    gems: [
      { x: 6, y: 1 },
      { x: 0, y: 10 },
    ],
    chasers: stream(line(3, 0, 3, 11), 6),
    careful: true,
    colors: ['blue', 'purple', 'white'],
    sizes: [
      [1, 2],
      [2, 2],
      [2, 4],
    ],
    limit: 2,
    beat: 600,
  }),
];

export const getMission = (id: string) => [...MISSIONS, ...RELAYS].find((m) => m.id === id);
/** The mission that follows this one in its own list. */
export const missionAfter = (id: string) => [MISSIONS, RELAYS].map((list) => list[list.findIndex((m) => m.id === id) + 1 || -1]).find(Boolean);

export interface Run {
  beat: number;
  walkers: { at: Node; home: boolean }[];
  gems: boolean[];
  chasers: { i: number; stopped: boolean; gone: boolean }[];
  /** How often a friend was bumped and had to start again. */
  bumps: number;
  /** A friend was just bumped: everything waits until the child is ready again. */
  bumped: boolean;
  won: boolean;
}

export type Happening = { type: 'hop' | 'wait' | 'gem' | 'home' | 'stop' | 'bump' | 'win'; at: Node };

const on = (m: Mission, s: Spot): Node => ({ ...s, layer: heightAt(m.land, s.x, s.y) });

/** Everyone back at the start. Gems that were picked up and the bump count are kept. */
export function begin(m: Mission, before?: Run): Run {
  return {
    beat: 0,
    walkers: m.walkers.map((w) => ({ at: on(m, w.from), home: false })),
    gems: before?.gems ?? (m.gems ?? []).map(() => false),
    chasers: (m.chasers ?? []).map(() => ({ i: 0, stopped: false, gone: false })),
    bumps: before?.bumps ?? 0,
    bumped: false,
    won: false,
  };
}

export const chaserAt = (m: Mission, run: Run, n: number): Node => on(m, m.chasers![n].track[run.chasers[n].i]);

export const key = (n: Node) => `${n.x},${n.y},${n.layer}`;
const far = (a: Spot, b: Spot) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** Every place a friend can get to from here, with how he got there. He hops one cell and climbs or drops one layer at a time. */
export function reach(floor: (x: number, y: number, layer: number) => boolean, from: Node, climb = 1) {
  const came = new Map<string, { node: Node; from: Node | null; steps: number }>([[key(from), { node: from, from: null, steps: 0 }]]);
  const queue = [from];
  while (queue.length > 0) {
    const here = queue.shift()!;
    const steps = came.get(key(here))!.steps + 1;
    for (const [dx, dy] of [
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 0],
    ]) {
      for (const dl of hops(climb)) {
        const next = { x: here.x + dx, y: here.y + dy, layer: here.layer + dl };
        if (next.layer < 0 || came.has(key(next)) || !floor(next.x, next.y, next.layer)) continue;
        came.set(key(next), { node: next, from: here, steps });
        queue.push(next);
      }
    }
  }
  return came;
}

/** The first hop of the way from the start of `came` to `to`. */
function firstHop(came: ReturnType<typeof reach>, to: Node): Node {
  let at = came.get(key(to))!;
  while (at.from && came.get(key(at.from))!.from) at = came.get(key(at.from))!;
  return at.node;
}

/**
 * One beat. Rocks and carts move first; if one rolls into a friend, that is a bump and the beat ends.
 * Then every friend takes one hop: to the nearest star he can reach, then home; when the way is
 * not there yet he goes as near as he can and waits. The mission is won when all are home.
 */
export function step(m: Mission, run: Run, built: Brick[]): { run: Run; happened: Happening[] } {
  if (run.won || run.bumped) return { run, happened: [] };
  const happened: Happening[] = [];
  const beat = run.beat + 1;
  const open = floorOf(m, built, []);

  const chasers = run.chasers.map((c, n) => {
    const def = m.chasers![n];
    if (c.stopped || c.gone || beat <= def.delay || (beat - def.delay - 1) % (def.every ?? 1) !== 0) return c;
    const next = def.track[c.i + 1];
    if (!next && def.loops) return { ...c, i: 0 };
    if (!next) return def.leaves ? { ...c, gone: true } : { ...c, stopped: true };
    const to = on(m, next);
    if (!open(to.x, to.y, to.layer)) {
      happened.push({ type: 'stop', at: on(m, def.track[c.i]) });
      return { ...c, stopped: true };
    }
    return { ...c, i: c.i + 1 };
  });
  const rolling = chasers.map((c, n) => ({ c, at: on(m, m.chasers![n].track[c.i]) })).filter((x) => !x.c.gone);
  const hit = run.walkers.find((w) => !w.home && rolling.some((r) => !r.c.stopped && r.at.x === w.at.x && r.at.y === w.at.y));
  if (hit) {
    happened.push({ type: 'bump', at: hit.at });
    return { run: { ...run, beat, chasers, bumps: run.bumps + 1, bumped: true }, happened };
  }

  const gems = [...run.gems];
  // Careful friends keep off every cell a rolling thing can still get to.
  const live = m.careful
    ? chasers.flatMap((c, n) => {
        if (c.stopped || c.gone) return [];
        const track = m.chasers![n].track;
        const out: Spot[] = [];
        // From where it is now to whatever stops it; one that comes round again also from the start.
        for (const start of m.chasers![n].loops ? [c.i, 0] : [c.i]) {
          for (let i = start; i < track.length; i++) {
            const to = on(m, track[i]);
            if (i > start && !open(to.x, to.y, to.layer)) break;
            out.push(track[i]);
          }
        }
        return out;
      })
    : [];
  const banned = [...rolling.map((r) => r.at), ...live];
  const floor = floorOf(m, built, banned);
  const home = on(m, m.home);
  const swimFloor = floorOf(m, built, banned, true);
  const walkers = run.walkers.map((w, n) => {
    if (w.home) return w;
    const came = reach(m.walkers[n].swims ? swimFloor : floor, w.at, m.walkers[n].climbs ?? 1);
    const left = (m.gems ?? []).map((g, i) => ({ node: on(m, g), i })).filter((g) => !gems[g.i]);
    const here = left.find((g) => key(g.node) === key(w.at));
    if (here) {
      gems[here.i] = true;
      happened.push({ type: 'gem', at: w.at });
      return w;
    }
    const near = left.filter((g) => came.has(key(g.node))).sort((a, b) => came.get(key(a.node))!.steps - came.get(key(b.node))!.steps)[0];
    let target: Node | null = near?.node ?? null;
    if (!target && left.length === 0 && came.has(key(home))) {
      if (came.get(key(home))!.steps <= 1) {
        happened.push({ type: 'home', at: w.at });
        return { ...w, home: true };
      }
      target = home;
    }
    if (!target) {
      // No way yet: go as near as possible to what he wants and wait there.
      const wish = left.length > 0 ? [...left].sort((a, b) => far(a.node, w.at) - far(b.node, w.at))[0].node : home;
      const best = [...came.values()].sort((a, b) => far(a.node, wish) - far(b.node, wish) || a.steps - b.steps)[0];
      if (key(best.node) === key(w.at) || far(best.node, wish) >= far(w.at, wish)) {
        happened.push({ type: 'wait', at: w.at });
        return w;
      }
      target = best.node;
    }
    const at = firstHop(came, target);
    happened.push({ type: 'hop', at });
    return { ...w, at };
  });
  const won = walkers.every((w) => w.home);
  if (won) happened.push({ type: 'win', at: home });
  return { run: { ...run, beat, chasers, walkers, gems, won }, happened };
}

/** Three stars, less one for every bump, one for being slower than the gold time, one for more bricks than needed. Never less than one. */
export function missionStars(m: Mission, result: { bumps: number; ms: number; used: number }): number {
  let stars = 3 - result.bumps;
  if (m.gold && result.ms > m.gold * 1000) stars--;
  if (m.par && result.used > m.par) stars--;
  return Math.max(1, Math.min(3, stars));
}

/** Plays a mission to the end with these bricks on the table from the start. For tests and checks. */
export function playOut(m: Mission, built: Brick[], beats = 80): Run {
  let run = begin(m);
  for (let i = 0; i < beats && !run.won && !run.bumped; i++) run = step(m, run, built).run;
  return run;
}
