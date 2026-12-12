/**
 * The shelf: the child keeps a copy of something they built and stamps it into any world, as
 * often as they like. Rules only. A model is the pieces that are pressed together, written from
 * its own corner.
 */
import { topOf, type Brick } from '@/domain/challenges';

import { collides, holds } from './build3d';

export type ModelPiece = Omit<Brick, 'id'>;
export type Model = ModelPiece[];
export const SHELF_ROOM = 6;
/** The biggest build that fits on the shelf. */
export const MODEL_MAX = 80;

const over = (a: Brick, b: Brick) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d;

/** Every piece pressed onto the given one, directly or through others. Pieces only standing side by side are not joined. */
export function joined(bricks: Brick[], id: string): Brick[] {
  const start = bricks.find((b) => b.id === id);
  if (!start) return [];
  const seen = new Set([id]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const a = queue[i];
    for (const b of bricks) {
      if (seen.has(b.id) || !over(a, b)) continue;
      if (topOf(a) === b.z || topOf(b) === a.z) {
        seen.add(b.id);
        queue.push(b);
      }
    }
  }
  return queue;
}

/** The same pieces written from their own corner and their own floor, without names. */
export function toModel(pieces: Brick[]): Model {
  const x0 = Math.min(...pieces.map((p) => p.x));
  const y0 = Math.min(...pieces.map((p) => p.y));
  const z0 = Math.min(...pieces.map((p) => p.z));
  return pieces
    .map(({ id: _id, ...p }) => ({ ...p, x: p.x - x0, y: p.y - y0, z: p.z - z0 }))
    .sort((a, b) => a.z - b.z || a.x - b.x || a.y - b.y);
}

export const modelSize = (model: Model) => ({ w: Math.max(...model.map((p) => p.x + p.w)), d: Math.max(...model.map((p) => p.y + p.d)), h: Math.max(...model.map((p) => topOf(p))) });

/**
 * The pieces of a model put down around a spot: centred on it, kept on the table, and standing on
 * whatever is there, at the lowest height where the whole model fits. Nothing is given back when
 * it would not grip (its feet over a smooth top), so a stamped model always holds like a built one.
 */
export function stamp(world: Brick[], model: Model, at: { x: number; y: number }, size: number, name: (i: number) => string): Brick[] | null {
  if (model.length === 0) return null;
  const { w, d } = modelSize(model);
  if (w > size || d > size) return null;
  const x0 = Math.max(0, Math.min(size - w, Math.round(at.x - w / 2)));
  const y0 = Math.max(0, Math.min(size - d, Math.round(at.y - d / 2)));
  const top = world.reduce((h, b) => Math.max(h, topOf(b)), 0);
  for (let z0 = 0; z0 <= top; z0++) {
    const put = model.map((p, i) => ({ ...p, id: name(i), x: p.x + x0, y: p.y + y0, z: p.z + z0 }));
    if (put.some((p) => collides(world, p))) continue;
    // Its lowest pieces are its feet: at least one must be on the table or on studs.
    const feet = put.filter((p) => p.z === z0);
    return feet.some((p) => holds(world, p)) ? put : null;
  }
  return null;
}
