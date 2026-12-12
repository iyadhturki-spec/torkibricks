import { PLATE } from '@/game/build3d';
import { begin, getMission, missionAfter, missionStars, MISSIONS, playOut, RELAYS, step } from '@/game/missions';
import { ar } from '@/i18n/ar';
import { en } from '@/i18n/en';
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

/** Relay rescues: one plan that wins inside the limit, and plans that look right but leave someone behind. */
const RELAY_WIN: Record<string, ReturnType<typeof b>[]> = {
  'relay-pond': [b('a', 4, 6, 0, 4, 2)],
  // One long brick over the rocks' road: it stops them and is Torki's step.
  'relay-ledge': [b('a', 3, 6, 1, 4, 2)],
  'relay-three': [b('a', 5, 5, 0, 4, 2), b('d', 3, 1, 1, 1, 2)],
};
const RELAY_NEAR: Record<string, ReturnType<typeof b>[][]> = {
  // A bridge that is too short.
  'relay-pond': [[b('a', 4, 6, 0, 2, 2)]],
  // A step, but the rocks still roll; the rocks stopped, but no step.
  'relay-ledge': [[b('a', 3, 6, 1, 2, 2)], [b('c', 5, 1, 1, 1, 2)]],
  // A bridge only; the rocks stopped only; a bridge and a step up to the high star, which the monkey never needed.
  'relay-three': [[b('a', 5, 5, 0, 4, 2)], [b('d', 3, 1, 1, 1, 2)], [b('a', 5, 5, 0, 4, 2), b('s', 2, 9, 1, 1, 2)]],
};

describe('relay rescues', () => {
  it.each(RELAYS.map((m) => [m.id, m] as const))('%s: doing nothing does not win, the plan wins with full stars, near plans do not', (id, m) => {
    expect(playOut(m, [], 200).won).toBe(false);
    const run = playOut(m, RELAY_WIN[id]);
    expect(run).toMatchObject({ won: true, bumps: 0 });
    expect(run.gems.every(Boolean)).toBe(true);
    expect(RELAY_WIN[id].length).toBeLessThanOrEqual(m.limit!);
    expect(missionStars(m, { bumps: 0, ms: 1000, used: RELAY_WIN[id].length })).toBe(3);
    for (const near of RELAY_NEAR[id]) {
      expect(near.length).toBeLessThanOrEqual(m.limit!);
      expect(playOut(m, near, 200)).toMatchObject({ won: false, bumps: 0 });
    }
  });

  it('two bricks also win the rocky road, with one star less than the clever single brick', () => {
    const m = getMission('relay-ledge')!;
    const two = [b('a', 3, 6, 1, 2, 2), b('c', 5, 1, 1, 1, 2)];
    expect(playOut(m, two).won).toBe(true);
    expect(missionStars(m, { bumps: 0, ms: 1000, used: 2 })).toBe(2);
  });

  it('the duck swims and the monkey climbs two bricks, Torki does neither', () => {
    const pond = playOut(getMission('relay-pond')!, [], 60);
    expect(pond.walkers.map((w) => w.home)).toEqual([true, false]);
    // With the rocks stopped and no step: the monkey is home up on the ledge, Torki waits below.
    const ledge = playOut(getMission('relay-ledge')!, [b('c', 5, 1, 1, 1, 2)], 60);
    expect(ledge.walkers.map((w) => w.home)).toEqual([true, false]);
  });

  it('careful friends wait at the roadside: rocks never bump them', () => {
    const m = getMission('relay-ledge')!;
    let run = begin(m);
    for (let i = 0; i < 150; i++) {
      run = step(m, run, []).run;
      const rocks = run.chasers.map((c, n) => m.chasers![n].track[c.i]);
      for (const w of run.walkers) expect(rocks.some((r) => r.x === w.at.x && r.y === w.at.y)).toBe(false);
    }
    expect(run.bumps).toBe(0);
    // The stream never ends by itself.
    expect(run.chasers.every((c) => !c.gone && !c.stopped)).toBe(true);
  });

  it('a brick put down while rocks roll does not open the road until the rocks past it are gone', () => {
    const m = getMission('relay-three')!;
    let run = begin(m);
    for (let i = 0; i < 25; i++) run = step(m, run, [b('a', 5, 5, 0, 4, 2)]).run;
    for (let i = 0; i < 60 && !run.won; i++) run = step(m, run, [b('a', 5, 5, 0, 4, 2), b('d', 3, 1, 1, 1, 2)]).run;
    expect(run).toMatchObject({ won: true, bumps: 0 });
  });

  it('relays have their own order, start on solid ground, and have text in both languages', () => {
    expect(missionAfter('relay-pond')?.id).toBe('relay-ledge');
    expect(missionAfter('relay-three')).toBeUndefined();
    expect(missionAfter('rapids')).toBeUndefined();
    expect(missionAfter('duckling')?.id).toBe('boulder');
    for (const m of RELAYS) {
      for (const s of [m.home, ...m.walkers.map((w) => w.from), ...(m.gems ?? [])]) expect(heightAt(m.land, s.x, s.y)).toBeGreaterThan(0);
      for (const lang of [en, ar]) {
        expect((lang.game.mission.names as Record<string, string>)[m.id]).toBeTruthy();
        expect((lang.game.mission.goals as Record<string, string>)[m.id]).toBeTruthy();
      }
    }
  });
});
