/**
 * The mission editor: a child makes a rescue mission of his own. He picks a land and a friend,
 * says where the friend starts, where home is and where the stars lie, and how many bricks the
 * player gets. A mission is only "proven" once it has been shown that it can be won: either the
 * quick solver finds a way with one brick, or its maker wins it himself.
 */
import { BRICK, type Brick } from '@/domain/challenges';

import { PLATE } from './build3d';
import { reach, type Mission } from './missions';
import { floorOf, heightAt, type Spot } from './story';

export type BaseId = 'river' | 'ledge' | 'islands';
export const BASES: BaseId[] = ['river', 'ledge', 'islands'];
export type FriendId = 'torki' | 'duck' | 'monkey';
export const FRIENDS: FriendId[] = ['torki', 'duck', 'monkey'];
export type Tool = 'friend' | 'home' | 'star' | 'erase';
export const TOOLS: Tool[] = ['friend', 'home', 'star', 'erase'];
export const MAX_STARS = 3;
export const MAX_LIMIT = 4;
export const MINE_ROOM = 6;

export interface Draft {
  base: BaseId;
  friend: FriendId;
  from: Spot | null;
  home: Spot | null;
  stars: Spot[];
  limit: number;
}
export interface Mine {
  draft: Draft;
  proven: boolean;
}
export const emptyDraft = (): Draft => ({ base: 'river', friend: 'torki', from: null, home: null, stars: [], limit: 1 });

const block = (id: string, x: number, y: number, z: number, w: number, d: number, color: Brick['color']): Brick => ({ id: `land:${id}`, x, y, z: z * BRICK, w, d, color });
const LAND: Record<BaseId, Brick[]> = {
  // Two banks and four studs of water.
  river: [block('a', 0, 0, 0, 4, 12, 'green'), block('b', 8, 0, 0, 4, 12, 'green')],
  // Flat ground with a ledge two bricks high.
  ledge: [block('a', 0, 0, 0, 12, 12, 'green'), block('b', 0, 0, 1, 4, 12, 'brown'), block('c', 0, 0, 2, 4, 12, 'green')],
  // Two banks, an island between them, and a high corner.
  islands: [block('a', 0, 0, 0, 3, 12, 'green'), block('b', 9, 0, 0, 3, 12, 'green'), block('c', 5, 4, 0, 2, 4, 'green'), block('d', 0, 0, 1, 2, 4, 'brown'), block('e', 0, 0, 2, 2, 4, 'green')],
};
export const landOfBase = (base: BaseId): Brick[] => LAND[base];
export const waterOfBase = (base: BaseId): Spot[] => {
  const ground = LAND[base].filter((b) => b.z === 0);
  const out: Spot[] = [];
  for (let x = 0; x < PLATE; x++) for (let y = 0; y < PLATE; y++) if (heightAt(ground, x, y) === 0) out.push({ x, y });
  return out;
};

const LOOK = {
  torki: { look: { tint: 'blue', hat: 'torki' } },
  duck: { look: { tint: 'yellow', hat: 'duck' }, swims: true },
  monkey: { look: { tint: 'brown', hat: 'monkey' }, climbs: 2 },
} as const;
const SIZES: [number, number][] = [
  [1, 2],
  [2, 2],
  [2, 4],
];
const at = (a: Spot | null, b: Spot) => Boolean(a) && a!.x === b.x && a!.y === b.y;

/** What one touch with a tool does to the draft. Things only stand on land, and never two on one stud. */
export function touched(draft: Draft, tool: Tool, cell: Spot): Draft {
  if (cell.x < 0 || cell.y < 0 || cell.x >= PLATE || cell.y >= PLATE) return draft;
  const cleared: Draft = { ...draft, from: at(draft.from, cell) ? null : draft.from, home: at(draft.home, cell) ? null : draft.home, stars: draft.stars.filter((s) => !at(s, cell)) };
  if (tool === 'erase') return cleared;
  if (heightAt(LAND[draft.base], cell.x, cell.y) === 0) return draft;
  if (tool === 'friend') return { ...cleared, from: cell };
  if (tool === 'home') return { ...cleared, home: cell };
  // A second touch on a star takes it away again.
  if (draft.stars.some((s) => at(s, cell))) return cleared;
  return cleared.stars.length >= MAX_STARS ? draft : { ...cleared, stars: [...cleared.stars, cell] };
}

/** Another land: everything that no longer stands on land is taken off. */
export function onBase(draft: Draft, base: BaseId): Draft {
  const ok = (s: Spot) => heightAt(LAND[base], s.x, s.y) > 0;
  return { ...draft, base, from: draft.from && ok(draft.from) ? draft.from : null, home: draft.home && ok(draft.home) ? draft.home : null, stars: draft.stars.filter(ok) };
}

/** The draft as a mission that can be played. Nothing moves by itself in a child's own mission, so there is no bump and no hurry. */
export function toMission(draft: Draft, id: string): Mission | null {
  if (!draft.from || !draft.home) return null;
  return {
    id,
    scenery: draft.base === 'ledge' ? 'jungle' : 'pond',
    land: LAND[draft.base],
    water: waterOfBase(draft.base),
    walkers: [{ ...LOOK[draft.friend], from: draft.from }],
    home: draft.home,
    homeLook: { tint: 'white', hat: 'rabbit' },
    ...(draft.stars.length ? { gems: draft.stars } : {}),
    colors: ['red', 'yellow', 'blue'],
    sizes: SIZES,
    limit: Math.max(1, Math.min(MAX_LIMIT, draft.limit)),
    beat: 600,
  };
}

/** With these bricks on the table, can the friend get to every star and then home? */
export function winnable(m: Mission, built: Brick[]): boolean {
  const walker = m.walkers[0];
  const stand = (s: Spot) => ({ ...s, layer: heightAt(m.land, s.x, s.y) });
  const came = reach(floorOf(m, built, [], walker.swims), stand(walker.from), walker.climbs ?? 1);
  return [m.home, ...(m.gems ?? [])].every((s) => {
    const n = stand(s);
    return came.has(`${n.x},${n.y},${n.layer}`);
  });
}

/** The quick solver: one brick, tried in every place it can lie. Returns the brick that wins, or null. */
export function solveWithOne(m: Mission): Brick | null {
  const taken = [m.home, m.walkers[0].from, ...(m.gems ?? [])];
  for (const [short, long] of m.sizes) {
    for (const [w, d] of short === long ? [[short, long]] : [[short, long], [long, short]]) {
      for (let x = 0; x + w <= PLATE; x++) {
        for (let y = 0; y + d <= PLATE; y++) {
          if (taken.some((s) => s.x >= x && s.x < x + w && s.y >= y && s.y < y + d)) continue;
          let z = 0;
          for (let i = x; i < x + w; i++) for (let j = y; j < y + d; j++) z = Math.max(z, heightAt(m.land, i, j));
          const brick: Brick = { id: 'solver', x, y, z, w, d, color: m.colors[0] };
          if (winnable(m, [brick])) return brick;
        }
      }
    }
  }
  return null;
}

export type DraftProblem = 'noFriend' | 'noHome' | 'tooEasy';
/** Why a draft cannot be kept yet. */
export function draftProblem(draft: Draft): DraftProblem | null {
  if (!draft.from) return 'noFriend';
  if (!draft.home) return 'noHome';
  return winnable(toMission(draft, 'draft')!, []) ? 'tooEasy' : null;
}

/** A kept mission: proven at once when the quick solver finds a way with one brick; otherwise its maker has to win it. */
export const kept = (draft: Draft): Mine => ({ draft, proven: solveWithOne(toMission(draft, 'draft')!) !== null });

/** Reads the kept missions from what was stored, leaving out anything that is not a whole mission. */
export function readMine(text: string | null): Mine[] {
  try {
    const list = JSON.parse(text ?? '[]') as Mine[];
    if (!Array.isArray(list)) return [];
    return list.filter((m) => m && m.draft && BASES.includes(m.draft.base) && FRIENDS.includes(m.draft.friend) && toMission(m.draft, 'x') !== null).slice(0, MINE_ROOM);
  } catch {
    return [];
  }
}
export const MINE_KEY = 'mission.mine';
export const mineId = (i: number) => `mine-${i}`;
export const mineIndex = (id: string) => (/^mine-\d+$/.test(id) ? Number(id.slice(5)) : -1);
