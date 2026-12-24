/** Rules of a guided build. Pure: which places are open now, and which pieces the child is offered. */
import { heightOf, type Brick } from '@/domain/challenges';

import { holds } from './build3d';
import type { Guided } from './bigbuilds';

/** Pieces are the same when they look the same in the hand, whichever way they are turned. */
export const lookOf = (b: Brick) => `${b.kind ?? 'brick'}|${Math.min(b.w, b.d)}x${Math.max(b.w, b.d)}|${b.color}`;

/** The step being built: the first that still misses a piece. Equal to the number of steps when all is built. */
export function stepNow(plan: Guided, placed: ReadonlySet<string>): number {
  const i = plan.steps.findIndex((s) => s.some((b) => !placed.has(b.id)));
  return i < 0 ? plan.steps.length : i;
}

/** The pieces of this step still to go on, counted by look, in building order. */
export function offer(plan: Guided, placed: ReadonlySet<string>): { look: string; piece: Brick; count: number }[] {
  const out: { look: string; piece: Brick; count: number }[] = [];
  for (const b of plan.steps[stepNow(plan, placed)] ?? []) {
    if (placed.has(b.id)) continue;
    const had = out.find((o) => o.look === lookOf(b));
    if (had) had.count++;
    else out.push({ look: lookOf(b), piece: b, count: 1 });
  }
  return out;
}

/** The places where the piece in the hand can go now: its places in this step that already have something to hold on to. */
export function places(plan: Guided, placed: ReadonlySet<string>, look: string): Brick[] {
  const built = plan.steps.flat().filter((b) => placed.has(b.id));
  return (plan.steps[stepNow(plan, placed)] ?? []).filter((b) => !placed.has(b.id) && lookOf(b) === look && holds(built, b));
}

/** Read a saved build. Unknown pieces are dropped, and so is everything after a gap, so the build always stands. */
export function resume(plan: Guided, raw: string | null): Set<string> {
  try {
    const ids = new Set(raw ? (JSON.parse(raw) as string[]) : []);
    const out = new Set<string>();
    for (const step of plan.steps) {
      const done = step.filter((b) => ids.has(b.id));
      if (done.length < step.length) break;
      done.forEach((b) => out.add(b.id));
    }
    return out;
  } catch {
    return new Set();
  }
}

export const tallness = (plan: Guided) => Math.max(...plan.steps.flat().map((b) => b.z + heightOf(b)));
