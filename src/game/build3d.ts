/**
 * Rules of the 3D building table. Pure functions: where a brick lands, what may be moved,
 * and whether a build matches a goal. The 3D scene only draws what these decide.
 *
 * A brick is { x, y, z, w, d }: x and y are stud cells on the plate, z is the layer,
 * w and d are its size along x and y.
 */
import type { Brick } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

export const PLATE = 12;

export interface Piece {
  color: BrickColor;
  w: number;
  d: number;
}

const overlaps = (a: { x: number; y: number; w: number; d: number }, b: { x: number; y: number; w: number; d: number }) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d;

export const turned = (p: Piece): Piece => ({ ...p, w: p.d, d: p.w });

/** Keep a footprint on the plate. */
export function clampToPlate(x: number, y: number, w: number, d: number): { x: number; y: number } {
  return { x: Math.max(0, Math.min(PLATE - w, x)), y: Math.max(0, Math.min(PLATE - d, y)) };
}

/** A brick dropped from above lands on the highest thing under any part of it, so it can overhang. */
export function landingLayer(bricks: Brick[], foot: { x: number; y: number; w: number; d: number }, ignoreId?: string): number {
  let z = 0;
  for (const b of bricks) {
    if (b.id !== ignoreId && overlaps(b, foot)) z = Math.max(z, b.z + 1);
  }
  return z;
}

/**
 * Where a brick comes to rest when it is put in at a given height: if that layer is taken
 * it goes up until there is room, then it sinks until something holds it. So a brick slid
 * in at ground level goes UNDER a bridge, and one put on top of the bridge stays on top.
 */
export function settleLayer(bricks: Brick[], foot: { x: number; y: number; w: number; d: number }, from: number, ignoreId?: string): number {
  const taken = (z: number) => bricks.some((b) => b.id !== ignoreId && b.z === z && overlaps(b, foot));
  let z = Math.max(0, from);
  while (taken(z)) z++;
  while (z > 0 && !taken(z - 1)) z--;
  return z;
}

/**
 * Where a piece goes when the child points at a spot (in stud units, may be fractional).
 * The piece is centred on the spot and snapped to the studs. It goes in at the height of
 * what the finger points at: the plate, or the top of the brick named by `brickId`.
 * To stack, point at the top of a brick; pointing beside a brick puts the piece beside it.
 */
export function landing(bricks: Brick[], piece: Piece, spot: { x: number; y: number; brickId?: string; side?: boolean }, ignoreId?: string): Omit<Brick, 'id'> {
  const at = clampToPlate(Math.round(spot.x - piece.w / 2), Math.round(spot.y - piece.d / 2), piece.w, piece.d);
  const under = spot.brickId && spot.brickId !== ignoreId ? bricks.find((b) => b.id === spot.brickId) : undefined;
  // Touching the side of a brick means "beside it, at its level"; touching its top means "on it".
  const height = under ? under.z + (spot.side ? 0 : 1) : 0;
  const taken = (x: number, y: number) => bricks.some((b) => b.id !== ignoreId && b.z === height && overlaps(b, { x, y, w: piece.w, d: piece.d }));
  let best = at;
  if (taken(at.x, at.y)) {
    // A neighbour is in the way at this height. Rather than climb onto it, shift a little so
    // the brick sits NEXT to it, as long as it still covers the stud under the finger.
    const px = Math.max(0, Math.min(PLATE - 1, Math.floor(spot.x)));
    const py = Math.max(0, Math.min(PLATE - 1, Math.floor(spot.y)));
    let bestShift = Infinity;
    for (let x = Math.max(0, px - piece.w + 1); x <= Math.min(PLATE - piece.w, px); x++) {
      for (let y = Math.max(0, py - piece.d + 1); y <= Math.min(PLATE - piece.d, py); y++) {
        const shift = Math.abs(x - at.x) + Math.abs(y - at.y);
        if (shift < bestShift && !taken(x, y)) {
          bestShift = shift;
          best = { x, y };
        }
      }
    }
  }
  const foot = { ...best, w: piece.w, d: piece.d };
  return { ...foot, z: settleLayer(bricks, foot, height, ignoreId), color: piece.color };
}

/** The highest brick under a footprint: what a finger coming straight down on that area touches first. */
export function topUnder(bricks: Brick[], foot: { x: number; y: number; w: number; d: number }): Brick | undefined {
  return bricks.filter((b) => overlaps(b, foot)).sort((a, b) => b.z - a.z)[0];
}

/**
 * A brick can be picked up when nothing needs it to stand. A brick lying under a bridge is
 * free as long as the bridge has two other bricks to rest on (its legs).
 */
export function isFree(bricks: Brick[], id: string): boolean {
  const b = bricks.find((x) => x.id === id);
  if (!b) return false;
  return bricks
    .filter((o) => o.id !== id && o.z === b.z + 1 && overlaps(o, b))
    .every((o) => bricks.filter((u) => u.id !== id && u.z === b.z && overlaps(u, o)).length >= 2);
}

/** Move a free brick by whole studs, or turn it. It slides at its own height, so it can go under a bridge. */
export function replaced(bricks: Brick[], id: string, change: { dx?: number; dy?: number; turn?: boolean }): Brick[] {
  const b = bricks.find((x) => x.id === id);
  if (!b || !isFree(bricks, id)) return bricks;
  const w = change.turn ? b.d : b.w;
  const d = change.turn ? b.w : b.d;
  const at = clampToPlate(b.x + (change.dx ?? 0), b.y + (change.dy ?? 0), w, d);
  const foot = { ...at, w, d };
  const moved: Brick = { ...b, ...foot, z: settleLayer(bricks, foot, b.z, id) };
  return bricks.map((x) => (x.id === id ? moved : x));
}

type Shape = Pick<Brick, 'x' | 'y' | 'z' | 'w' | 'd' | 'color'>;

function signature(shapes: Shape[]): string {
  const minX = Math.min(...shapes.map((s) => s.x));
  const minY = Math.min(...shapes.map((s) => s.y));
  return shapes
    .map((s) => `${s.x - minX},${s.y - minY},${s.z},${s.w},${s.d},${s.color}`)
    .sort()
    .join(';');
}

/** Quarter turn of a whole build around the vertical axis. */
function quarterTurn(shapes: Shape[]): Shape[] {
  return shapes.map((s) => ({ ...s, x: -s.y - s.d, y: s.x, w: s.d, d: s.w }));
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
  const key = (s: Shape, ox: number, oy: number) => `${s.x - ox},${s.y - oy},${s.z},${s.w},${s.d},${s.color}`;
  const gx = Math.min(...goal.map((s) => s.x));
  const gy = Math.min(...goal.map((s) => s.y));
  const want = new Set(goal.map((s) => key(s, gx, gy)));
  let best = 0;
  let shapes = built;
  for (let turn = 0; turn < 4; turn++) {
    // Try every built brick as the anchor of every goal brick of the same kind.
    for (const anchor of shapes) {
      for (const g of goal) {
        if (g.color !== anchor.color || g.w !== anchor.w || g.d !== anchor.d || g.z !== anchor.z) continue;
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
