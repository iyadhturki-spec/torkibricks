import { draftProblem, emptyDraft, kept, landOfBase, onBase, readMine, solveWithOne, toMission, touched, winnable, type Draft } from '@/game/editor';
import { playOut } from '@/game/missions';

const river: Draft = { ...emptyDraft(), from: { x: 10, y: 6 }, home: { x: 1, y: 6 } };

describe('the mission editor', () => {
  it('things only stand on land, one to a stud, and at most three stars', () => {
    let d = emptyDraft();
    expect(touched(d, 'friend', { x: 5, y: 5 })).toBe(d); // water
    d = touched(d, 'friend', { x: 10, y: 6 });
    d = touched(d, 'home', { x: 10, y: 6 });
    expect(d.from).toBeNull();
    expect(d.home).toEqual({ x: 10, y: 6 });
    d = touched(d, 'friend', { x: 9, y: 2 });
    for (const y of [0, 1, 2, 3]) d = touched(d, 'star', { x: 1, y });
    expect(d.stars).toHaveLength(3);
    d = touched(d, 'star', { x: 1, y: 0 });
    expect(d.stars).toHaveLength(2);
    d = touched(d, 'erase', { x: 9, y: 2 });
    expect(d.from).toBeNull();
    expect(touched(d, 'home', { x: 40, y: 0 })).toBe(d);
  });

  it('says what is still missing, and refuses a mission that needs no bricks', () => {
    expect(draftProblem(emptyDraft())).toBe('noFriend');
    expect(draftProblem({ ...emptyDraft(), from: { x: 10, y: 6 } })).toBe('noHome');
    expect(draftProblem(river)).toBeNull();
    expect(draftProblem({ ...river, home: { x: 9, y: 1 } })).toBe('tooEasy');
    // The duck swims the river by herself.
    expect(draftProblem({ ...river, friend: 'duck' })).toBe('tooEasy');
    // The monkey climbs the ledge by herself, Torki does not.
    const ledge: Draft = { ...emptyDraft(), base: 'ledge', from: { x: 10, y: 6 }, home: { x: 1, y: 6 } };
    expect(draftProblem(ledge)).toBeNull();
    expect(draftProblem({ ...ledge, friend: 'monkey' })).toBe('tooEasy');
  });

  it('the quick solver proves a one-brick mission, and its brick really wins when played', () => {
    const m = toMission(river, 'mine-0')!;
    const brick = solveWithOne(m)!;
    expect(brick).not.toBeNull();
    expect(playOut(m, [brick])).toMatchObject({ won: true, bumps: 0 });
    expect(playOut(m, []).won).toBe(false);
    expect(kept(river).proven).toBe(true);
  });

  it('a mission that needs two bricks is kept unproven until its maker wins it', () => {
    const far: Draft = { ...emptyDraft(), base: 'islands', from: { x: 10, y: 6 }, home: { x: 1, y: 8 }, limit: 2 };
    expect(draftProblem(far)).toBeNull();
    expect(kept(far).proven).toBe(false);
    const m = toMission(far, 'mine-1')!;
    const two = [
      { id: 'a', x: 7, y: 5, z: 0, w: 2, d: 2, color: 'red' as const },
      { id: 'b', x: 3, y: 5, z: 0, w: 2, d: 2, color: 'red' as const },
    ];
    expect(winnable(m, two)).toBe(true);
    expect(playOut(m, two).won).toBe(true);
    expect(winnable(m, two.slice(0, 1))).toBe(false);
  });

  it('what winnable says is what playing shows, stars included', () => {
    const d: Draft = { ...river, stars: [{ x: 9, y: 0 }, { x: 2, y: 11 }] };
    const m = toMission(d, 'mine-2')!;
    const bridge = [{ id: 'a', x: 4, y: 3, z: 0, w: 4, d: 2, color: 'red' as const }];
    expect(winnable(m, bridge)).toBe(true);
    const run = playOut(m, bridge, 120);
    expect(run.won).toBe(true);
    expect(run.gems).toEqual([true, true]);
  });

  it('changing the land takes off what no longer stands on land', () => {
    const d = onBase({ ...river, stars: [{ x: 3, y: 3 }, { x: 10, y: 1 }] }, 'islands');
    expect(d.stars).toEqual([{ x: 10, y: 1 }]);
    expect(d.from).toEqual({ x: 10, y: 6 });
    expect(landOfBase('islands').length).toBeGreaterThan(3);
  });

  it('reads kept missions back, and drops what is broken', () => {
    const good = kept(river);
    expect(readMine(JSON.stringify([good, { draft: { base: 'moon' } }, null]))).toEqual([good]);
    expect(readMine('not json')).toEqual([]);
    expect(readMine(null)).toEqual([]);
  });
});
