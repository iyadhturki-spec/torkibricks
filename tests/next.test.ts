import { BIG_BUILDS, starOf } from '@/game/bigbuilds';
import { carsFor, drive, NO_GROUND, roadSpots, type Car, type Ground } from '@/game/ground';
import { ISLANDS } from '@/game/levels';
import { MISSIONS } from '@/game/missions';
import { doorCounts, nextUp } from '@/game/next';
import { canOpen } from '@/game/open';
import { QUESTS } from '@/game/quests';
import { STORY } from '@/game/story';

describe('what is open', () => {
  const row = ['a', 'b', 'c', 'd'];
  it('lets one be left behind, not two', () => {
    expect(row.map((_, i) => canOpen({}, row, i))).toEqual([true, true, false, false]);
    expect(row.map((_, i) => canOpen({ b: 1 }, row, i))).toEqual([true, true, true, false]);
    expect(row.map((_, i) => canOpen({ a: 1, b: 1 }, row, i))).toEqual([true, true, true, true]);
  });
  it('never closes what was won', () => expect(canOpen({ d: 1 }, row, 3)).toBe(true));
});

describe('what to play next', () => {
  it('goes round the kinds of play and reaches the end of everything', () => {
    const stars: Record<string, number> = {};
    const star = { build: 'build-', mission: 'mission-', story: 'story-', quest: 'quest-' } as const;
    let last = '';
    let same = 0;
    let steps = 0;
    for (let n = nextUp(stars); n; n = nextUp(stars)) {
      if (n.track === last) same++;
      last = n.track;
      stars[n.track === 'island' ? n.href.replace('/play/', '') : star[n.track] + n.id] = 3;
      expect(++steps).toBeLessThan(500);
    }
    const all = BIG_BUILDS.length + MISSIONS.length + STORY.length + QUESTS.length + ISLANDS.filter((i) => !i.soon).reduce((s, i) => s + i.levels.length, 0);
    expect(steps).toBe(all);
    // Only the long tail of island games comes in a row.
    expect(same).toBeLessThan(all);
    const doors = doorCounts(stars);
    expect(doors.build).toEqual({ won: BIG_BUILDS.length, total: BIG_BUILDS.length });
    expect(doors.adventures.won).toBe(doors.adventures.total);
    expect(doors.islands.won).toBe(doors.islands.total);
  });
  it('starts with the first big build', () => {
    expect(nextUp({})).toMatchObject({ track: 'build', href: `/build/${BIG_BUILDS[0].id}` });
    expect(nextUp({ [starOf(BIG_BUILDS[0])]: 3 })?.track).toBe('story');
  });
});

describe('cars on a painted road', () => {
  const none = () => false;
  const paint = (cells: [number, number][]): Ground => ({ ...NO_GROUND, paint: Object.fromEntries(cells.map(([x, y]) => [`${x},${y}`, 'road' as const])) });
  const street = Array.from({ length: 12 }, (_, y) => [4, y] as [number, number]);
  it('come with ten studs of road, three at most', () => {
    expect(carsFor(roadSpots(paint(street.slice(0, 9)), [], none))).toBe(0);
    expect(carsFor(roadSpots(paint(street), [], none))).toBe(1);
    expect(carsFor(roadSpots(paint(Array.from({ length: 80 }, (_, i) => [i % 8, Math.floor(i / 8)])), [], none))).toBe(3);
  });
  it('stay on the road, turn round at its end and never drive into each other or a build', () => {
    const wall = (x: number, y: number) => x === 4 && y === 9;
    const road = roadSpots(paint(street), [], wall);
    let car: Car | null = null;
    const seen = new Set<number>();
    for (let i = 0; i < 60; i++) {
      const before: Car | null = car;
      car = drive(road, car, [], 0.5);
      expect(road.has(`${car!.x},${car!.y}`)).toBe(true);
      if (before) expect(Math.abs(before.x - car!.x) + Math.abs(before.y - car!.y)).toBe(1);
      seen.add(car!.y);
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    const at: Car = { x: 4, y: 2, layer: 0, dx: 0, dy: 1 };
    expect(drive(road, at, [{ x: 4, y: 3 }], 0.5)).toMatchObject({ x: 4, y: 2 });
  });
  it('leave when the road is gone and move when it is built over', () => {
    expect(drive(new Map(), { x: 1, y: 1, layer: 0, dx: 0, dy: 1 }, [], 0)).toBeNull();
    const road = roadSpots(paint(street), [], (_, y) => y < 5);
    expect(drive(road, { x: 4, y: 2, layer: 0, dx: 0, dy: 1 }, [], 0)!.y).toBeGreaterThanOrEqual(5);
  });
});
