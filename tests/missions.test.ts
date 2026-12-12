import { PLATE } from '@/game/build3d';
import { begin, missionStars, MISSIONS, playOut, step } from '@/game/missions';
import { heightAt } from '@/game/story';

const b = (id: string, x: number, y: number, z: number, w: number, d: number) => ({ id, x, y, z: z * 3, w, d, color: 'red' as const });
/** One way to win each mission without a bump. */
const SOLUTIONS: Record<string, ReturnType<typeof b>[]> = {
  duckling: [b('a', 5, 6, 0, 2, 2)],
  boulder: [b('a', 4, 5, 0, 2, 2)],
  gems: [b('a', 9, 3, 1, 2, 2), b('b', 3, 2, 0, 2, 2)],
  crates: [b('crate1', 5, 3, 0, 2, 2), b('crate2', 3, 5, 1, 2, 2)],
  road: [b('a', 5, 4, 1, 2, 4)],
  twins: [b('a', 8, 1, 0, 2, 2), b('b', 4, 1, 0, 2, 2)],
  rapids: [b('a', 8, 5, 0, 2, 2), b('b', 3, 5, 0, 2, 2)],
};

describe('rescue missions', () => {
  it.each(MISSIONS.map((m) => [m.id, m] as const))('%s cannot be won by doing nothing', (_id, m) => {
    expect(playOut(m, m.loose ?? []).won).toBe(false);
  });

  it.each(MISSIONS.map((m) => [m.id, m] as const))('%s can be won without a bump, inside its limits', (id, m) => {
    const bricks = SOLUTIONS[id];
    const run = playOut(m, bricks);
    expect(run.won).toBe(true);
    expect(run.bumps).toBe(0);
    expect(run.gems.every(Boolean)).toBe(true);
    const used = bricks.length - (m.loose?.length ?? 0);
    if (m.limit) expect(used).toBeLessThanOrEqual(m.limit);
    expect(missionStars(m, { bumps: 0, ms: 1000, used })).toBe(3);
  });

  it('everyone starts and ends on the plate, on solid ground', () => {
    for (const m of MISSIONS) {
      for (const s of [m.home, ...m.walkers.map((w) => w.from), ...(m.gems ?? []), ...(m.chasers ?? []).flatMap((c) => c.track)]) {
        expect(s.x >= 0 && s.y >= 0 && s.x < PLATE && s.y < PLATE).toBe(true);
      }
      for (const s of [m.home, ...m.walkers.map((w) => w.from), ...(m.gems ?? [])]) expect(heightAt(m.land, s.x, s.y)).toBeGreaterThan(0);
    }
  });

  it('a rolling rock bumps a friend who is stuck, and a brick in its way stops it', () => {
    const m = MISSIONS.find((x) => x.id === 'boulder')!;
    const bumped = playOut(m, []);
    expect(bumped.bumped).toBe(true);
    expect(bumped.bumps).toBe(1);
    // A wall across the causeway: the rocks stop, the monkey waits safely at the gap.
    const walled = playOut(m, [b('wall', 9, 5, 1, 1, 2)]);
    expect(walled.bumped).toBe(false);
    expect(walled.chasers.every((c) => c.stopped)).toBe(true);
  });

  it('after a bump everything starts again, but the count and the stars picked up are kept', () => {
    const m = MISSIONS.find((x) => x.id === 'rapids')!;
    const again = begin(m, { ...playOut(m, []), gems: [true, false] });
    expect(again.bumps).toBe(1);
    expect(again.bumped).toBe(false);
    expect(again.gems).toEqual([true, false]);
    expect(again.walkers[0].at).toMatchObject(m.walkers[0].from);
  });

  it('the two ducklings cannot get home over the islands that lead nowhere', () => {
    const m = MISSIONS.find((x) => x.id === 'twins')!;
    // A bridge to the lower island and on to the far bank helps one duckling, but the star is on the other island.
    expect(playOut(m, [b('a', 8, 9, 0, 2, 2), b('b', 4, 9, 0, 2, 2)]).won).toBe(false);
  });

  it('one long brick stops both carts, and stars are lost for bumps, time and extra bricks', () => {
    const m = MISSIONS.find((x) => x.id === 'road')!;
    expect(playOut(m, []).bumped).toBe(true);
    expect(missionStars(m, { bumps: 0, ms: 5000, used: 2 })).toBe(2);
    expect(missionStars(m, { bumps: 1, ms: 30000, used: 2 })).toBe(1);
    expect(missionStars(m, { bumps: 5, ms: 5000, used: 1 })).toBe(1);
  });

  it('nothing moves once a mission is won', () => {
    const m = MISSIONS[0];
    const won = playOut(m, SOLUTIONS.duckling);
    expect(step(m, won, SOLUTIONS.duckling).run).toBe(won);
  });
});
