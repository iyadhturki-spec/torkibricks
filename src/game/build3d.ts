/**
 * Rules of the 3D building table. Pure functions: where a piece lands, what holds it, what may
 * be moved, and whether a build matches a goal. The 3D scene only draws what these decide.
 *
 * A piece is { x, y, z, w, d, kind }: x and y are stud cells on the plate, w and d its size along
 * x and y. Heights are counted in plates: z is the bottom of the piece, a plate or tile is 1 tall,
 * a brick 3, a wall panel 6, a door 9 (see heightOf).
 */
import { BRICK, hasStuds, heightOf, topOf, type Brick, type PieceKind } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

/** The table for lessons, story scenes and missions is 12 studs each way. */
export const PLATE = 12;
/** The child's own worlds are much bigger. */
export const WORLD = 32;

export interface Piece {
  color: BrickColor;
  w: number;
  d: number;
  kind?: PieceKind;
  face?: 0 | 1 | 2 | 3;
}

type Foot = { x: number; y: number; w: number; d: number };
type Solid = Foot & { z: number; kind?: PieceKind };

const overlaps = (a: Foot, b: Foot) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d;

/** A quarter turn: the footprint swaps, and a slope then runs down to the next side. */
export const turned = (p: Piece): Piece => ({ ...p, w: p.d, d: p.w, ...(p.kind === 'slope' ? { face: (((p.face ?? 0) + 1) % 4) as 0 | 1 | 2 | 3 } : {}) });

/** Keep a footprint on the plate. */
export function clampToPlate(x: number, y: number, w: number, d: number, size = PLATE): { x: number; y: number } {
  return { x: Math.max(0, Math.min(size - w, x)), y: Math.max(0, Math.min(size - d, y)) };
}

/**
 * The space a piece fills, cell by cell, as [from, to) in plates. Most pieces fill their whole box.
 * An arch and a door frame stand on their two end studs and only their top plate spans the cells
 * between, so something low can stand under an arch and a friend can walk through a door.
 */
export function fills(b: Solid): { x: number; y: number; from: number; to: number }[] {
  const top = topOf(b);
  const hollow = b.kind === 'arch' || b.kind === 'door';
  const alongX = b.w >= b.d;
  const out: { x: number; y: number; from: number; to: number }[] = [];
  for (let i = 0; i < b.w; i++) {
    for (let j = 0; j < b.d; j++) {
      const n = alongX ? i : j;
      const leg = n === 0 || n === (alongX ? b.w : b.d) - 1;
      out.push({ x: b.x + i, y: b.y + j, from: hollow && !leg ? top - 1 : b.z, to: top });
    }
  }
  return out;
}


/** True when a piece put at this place would share space with one that is already there. */
export function collides(bricks: Brick[], piece: Solid, ignoreId?: string): boolean {
  const mine = fills(piece);
  const top = topOf(piece);
  return bricks.some((b) => {
    if (b.id === ignoreId || b.z >= top || topOf(b) <= piece.z || !overlaps(b, piece)) return false;
    const theirs = fills(b);
    return mine.some((m) => theirs.some((t) => t.x === m.x && t.y === m.y && m.from < t.to && t.from < m.to));
  });
}

/** The top of the highest thing under any part of a footprint, in plates. */
export function landingLayer(bricks: Brick[], foot: Foot, ignoreId?: string): number {
  let z = 0;
  for (const b of bricks) {
    if (b.id !== ignoreId && overlaps(b, foot)) z = Math.max(z, topOf(b));
  }
  return z;
}

/**
 * Where a piece comes to rest when it is put in at a given height: if that space is taken
 * it goes up until there is room, then it sinks until something holds it. So a brick slid
 * in at ground level goes UNDER a bridge, and one put on top of the bridge stays on top.
 */
export function settleLayer(bricks: Brick[], piece: Foot & { kind?: PieceKind }, from: number, ignoreId?: string): number {
  const taken = (z: number) => collides(bricks, { ...piece, z }, ignoreId);
  let z = Math.max(0, from);
  while (taken(z)) z++;
  while (z > 0 && !taken(z - 1)) z--;
  return z;
}

/**
 * Whether a piece grips where it rests: on the table, or with at least one of its own feet on a
 * stud of the piece under it. A piece that would rest only on tiles or slopes does not hold.
 */
export function holds(bricks: Brick[], piece: Solid, ignoreId?: string): boolean {
  if (piece.z === 0) return true;
  const feet = fills(piece).filter((f) => f.from === piece.z);
  return bricks.some((b) => b.id !== ignoreId && topOf(b) === piece.z && hasStuds(b) && feet.some((f) => f.x >= b.x && f.x < b.x + b.w && f.y >= b.y && f.y < b.y + b.d));
}

/**
 * Where a piece goes when the child points at a spot (in stud units, may be fractional).
 * The piece is centred on the spot and snapped to the studs. It goes in at the height of
 * what the finger points at: the plate, or the top of the brick named by `brickId`.
 * To stack, point at the top of a brick; pointing beside a brick puts the piece beside it.
 */
export function landing(bricks: Brick[], piece: Piece, spot: { x: number; y: number; brickId?: string; side?: boolean }, ignoreId?: string, size = PLATE): Omit<Brick, 'id'> {
  const at = clampToPlate(Math.round(spot.x - piece.w / 2), Math.round(spot.y - piece.d / 2), piece.w, piece.d, size);
  const under = spot.brickId && spot.brickId !== ignoreId ? bricks.find((b) => b.id === spot.brickId) : undefined;
  // Touching the side of a brick means "beside it, at its level"; touching its top means "on it".
  const height = under ? (spot.side ? under.z : topOf(under)) : 0;
  const shape = { w: piece.w, d: piece.d, kind: piece.kind };
  const taken = (x: number, y: number) => collides(bricks, { ...shape, x, y, z: height }, ignoreId);
  let best = at;
  if (taken(at.x, at.y)) {
    // A neighbour is in the way at this height. Rather than climb onto it, shift a little so
    // the brick sits NEXT to it, as long as it still covers the stud under the finger.
    const px = Math.max(0, Math.min(size - 1, Math.floor(spot.x)));
    const py = Math.max(0, Math.min(size - 1, Math.floor(spot.y)));
    let bestShift = Infinity;
    for (let x = Math.max(0, px - piece.w + 1); x <= Math.min(size - piece.w, px); x++) {
      for (let y = Math.max(0, py - piece.d + 1); y <= Math.min(size - piece.d, py); y++) {
        const shift = Math.abs(x - at.x) + Math.abs(y - at.y);
        if (shift < bestShift && !taken(x, y)) {
          bestShift = shift;
          best = { x, y };
        }
      }
    }
  }
  const foot = { ...best, ...shape };
  return { ...foot, z: settleLayer(bricks, foot, height, ignoreId), color: piece.color, ...(piece.kind ? { kind: piece.kind } : {}), ...(piece.face !== undefined ? { face: piece.face } : {}) };
}

/**
 * Like `landing`, but the piece never slides under anything: it always comes to rest on top of
 * whatever is below its footprint. For tables where the space under a beam is not part of the game.
 */
export function landingOnTop(bricks: Brick[], piece: Piece, spot: { x: number; y: number; brickId?: string; side?: boolean }, ignoreId?: string, size = PLATE): Omit<Brick, 'id'> {
  const put = landing(bricks, piece, spot, ignoreId, size);
  return { ...put, z: settleLayer(bricks, put, landingLayer(bricks, put, ignoreId), ignoreId) };
}

/** The highest brick under a footprint: what a finger coming straight down on that area touches first. */
export function topUnder(bricks: Brick[], foot: Foot): Brick | undefined {
  return bricks.filter((b) => overlaps(b, foot)).sort((a, b) => topOf(b) - topOf(a))[0];
}

/**
 * A brick can be picked up when nothing needs it to stand. A brick lying under a bridge is
 * free as long as the bridge has two other bricks to rest on (its legs).
 */
export function isFree(bricks: Brick[], id: string): boolean {
  const b = bricks.find((x) => x.id === id);
  if (!b) return false;
  return bricks
    .filter((o) => o.id !== id && o.z === topOf(b) && overlaps(o, b))
    .every((o) => bricks.filter((u) => u.id !== id && topOf(u) === o.z && overlaps(u, o)).length >= 2);
}

/** Move a free brick by whole studs, or turn it. It slides at its own height, so it can go under a bridge. */
export function replaced(bricks: Brick[], id: string, change: { dx?: number; dy?: number; turn?: boolean }, size = PLATE, onTop = false): Brick[] {
  const b = bricks.find((x) => x.id === id);
  if (!b || !isFree(bricks, id)) return bricks;
  const next = change.turn ? turned(b) : b;
  const at = clampToPlate(b.x + (change.dx ?? 0), b.y + (change.dy ?? 0), next.w, next.d, size);
  const foot = { ...at, w: next.w, d: next.d, kind: b.kind };
  const moved: Brick = { ...b, ...next, ...at, z: settleLayer(bricks, foot, onTop ? landingLayer(bricks, foot, id) : b.z, id) };
  return bricks.map((x) => (x.id === id ? moved : x));
}

type Shape = Pick<Brick, 'x' | 'y' | 'z' | 'w' | 'd' | 'color' | 'kind' | 'face'>;

const sort = (s: Shape) => `${s.kind ?? 'brick'}${s.kind === 'slope' ? (s.face ?? 0) : ''}`;

function signature(shapes: Shape[]): string {
  const minX = Math.min(...shapes.map((s) => s.x));
  const minY = Math.min(...shapes.map((s) => s.y));
  return shapes
    .map((s) => `${s.x - minX},${s.y - minY},${s.z},${s.w},${s.d},${s.color},${sort(s)}`)
    .sort()
    .join(';');
}

/** Quarter turn of a whole build around the vertical axis. */
function quarterTurn(shapes: Shape[]): Shape[] {
  return shapes.map((s) => ({ ...s, x: -s.y - s.d, y: s.x, w: s.d, d: s.w, ...(s.kind === 'slope' ? { face: (((s.face ?? 0) + 1) % 4) as 0 | 1 | 2 | 3 } : {}) }));
}

/** True when the build is the goal: same bricks in the same arrangement, anywhere on the plate, facing any way. */
export function matchesGoal(built: Shape[], goal: Shape[]): boolean {
  if (built.length !== goal.length || built.length === 0) return false;
  const want = signature(goal);
  let turnedBuild = built;
  for (let i = 0; i < 4; i++) {
    if (signature(turnedBuild) === want) return true;
    turnedBuild = quarterTurn(turnedBuild);
  }
  return false;
}

/** How many goal bricks are already right, for a gentle progress hint. Uses the best of the four facings. */
export function matchedCount(built: Shape[], goal: Shape[]): number {
  if (built.length === 0) return 0;
  const key = (s: Shape, ox: number, oy: number) => `${s.x - ox},${s.y - oy},${s.z},${s.w},${s.d},${s.color},${sort(s)}`;
  const gx = Math.min(...goal.map((s) => s.x));
  const gy = Math.min(...goal.map((s) => s.y));
  const want = new Set(goal.map((s) => key(s, gx, gy)));
  let best = 0;
  let shapes = built;
  for (let turn = 0; turn < 4; turn++) {
    // Try every built brick as the anchor of every goal brick of the same kind.
    for (const anchor of shapes) {
      for (const g of goal) {
        if (g.color !== anchor.color || g.w !== anchor.w || g.d !== anchor.d || g.z !== anchor.z || sort(g) !== sort(anchor)) continue;
        const ox = anchor.x - (g.x - gx);
        const oy = anchor.y - (g.y - gy);
        const hits = shapes.filter((s) => want.has(key(s, ox, oy))).length;
        best = Math.max(best, hits);
      }
    }
    shapes = quarterTurn(shapes);
  }
  return best;
}

/** The pieces a goal needs, without repeats, so the tray offers just those. */
export function piecesOf(goal: Shape[]): { colors: BrickColor[]; sizes: [number, number][] } {
  const colors = [...new Set(goal.map((g) => g.color))];
  const sizes = [...new Set(goal.map((g) => `${Math.min(g.w, g.d)}x${Math.max(g.w, g.d)}`))]
    .sort()
    .map((s) => s.split('x').map(Number) as [number, number]);
  return { colors, sizes };
}

export { hasStuds, heightOf, topOf };

/** Land that belongs to a scene: something to build on, never something to pick up. */
export const isLand = (id?: string) => Boolean(id && id.startsWith('land:'));

type Stand = { x: number; y: number; layer: number };
/** Would this piece touch a character? He needs his own cell free, two bricks high. */
export function onFriend(spot: Omit<Brick, 'id'>, stands: Stand[] = []): boolean {
  return stands.some(
    (c) => c.x >= spot.x && c.x < spot.x + spot.w && c.y >= spot.y && c.y < spot.y + spot.d && spot.z < c.layer + 2 * BRICK && spot.z + heightOf(spot) > c.layer,
  );
}

/** Why a piece cannot rest here: a character is in the way, or there are no studs to grip. Null when it can. */
export function whyNot(world: Brick[], spot: Omit<Brick, 'id'>, stands?: Stand[], ignoreId?: string): 'busy' | 'smooth' | null {
  if (onFriend(spot, stands)) return 'busy';
  return holds(world, spot, ignoreId) ? null : 'smooth';
}
