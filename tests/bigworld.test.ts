import type { Brick } from '@/domain/challenges';
import { clampToPlate, landing, PLATE, replaced, WORLD } from '@/game/build3d';
import { carryOver, friendStarts, getLand, LANDS, wander } from '@/game/quests';
import { floorOf } from '@/game/story';

const b = (id: string, x: number, y: number, z: number, w: number, d: number): Brick => ({ id, x, y, z, w, d, color: 'red' });

describe('the big world', () => {
  it('lessons keep the small table, worlds get the big one', () => {
    expect(PLATE).toBe(12);
    expect(WORLD).toBe(32);
    for (const land of LANDS) expect(land.size).toBe(WORLD);
  });

  it('a piece can be placed anywhere on the big table, and never past its edge', () => {
    expect(landing([], { color: 'red', w: 2, d: 2 }, { x: 25.2, y: 30.1 }, undefined, WORLD)).toMatchObject({ x: 24, y: 29, z: 0 });
    expect(landing([], { color: 'red', w: 4, d: 2 }, { x: 31.9, y: 31.9 }, undefined, WORLD)).toMatchObject({ x: 28, y: 30 });
    // The same finger on the small table stops at its edge.
    expect(landing([], { color: 'red', w: 2, d: 2 }, { x: 25.2, y: 30.1 })).toMatchObject({ x: 10, y: 10 });
    expect(clampToPlate(40, -3, 2, 2, WORLD)).toEqual({ x: 30, y: 0 });
  });

  it('a brick slides along the big table by the arrows', () => {
    const world = [b('a', 11, 5, 0, 2, 2)];
    expect(replaced(world, 'a', { dx: 1 }, WORLD)[0]).toMatchObject({ x: 12 });
    // On the small table it is already at the edge.
    expect(replaced([b('a', 10, 5, 0, 2, 2)], 'a', { dx: 1 })[0]).toMatchObject({ x: 10 });
  });

  it('friends can stand and walk far from the middle', () => {
    const meadow = getLand('meadow')!;
    const floor = floorOf(meadow, [], [], false, meadow.size);
    expect(floor(30, 30, 0)).toBe(true);
    expect(floor(32, 30, 0)).toBe(false);
    let at = { x: 31, y: 31, layer: 0 };
    for (let i = 0; i < 50; i++) {
      at = wander(meadow, [], at, [], (i * 7 % 10) / 10);
      expect(at.x).toBeLessThan(WORLD);
      expect(at.y).toBeLessThan(WORLD);
    }
  });

  it('friends gather near the middle and keep their feet dry', () => {
    for (const land of LANDS) {
      const starts = friendStarts(land, [], 13);
      expect(starts).toHaveLength(13);
      const wet = new Set(land.water.map((s) => `${s.x},${s.y}`));
      for (const s of starts) expect(s.layer > 0 || !wet.has(`${s.x},${s.y}`)).toBe(true);
    }
    for (const s of friendStarts(getLand('meadow')!, [], 13)) {
      expect(s.x).toBeGreaterThanOrEqual(10);
      expect(s.x).toBeLessThan(22);
    }
  });

  it('every land has its ground inside the table and water only where no land is', () => {
    for (const land of LANDS) {
      for (const k of land.land) {
        expect(k.x + k.w).toBeLessThanOrEqual(land.size);
        expect(k.y + k.d).toBeLessThanOrEqual(land.size);
      }
      for (const w of land.water) expect(land.land.some((k) => w.x >= k.x && w.x < k.x + k.w && w.y >= k.y && w.y < k.y + k.d)).toBe(false);
    }
  });

  it('an old meadow moves to the middle of the big one, piece for piece', () => {
    const old = [b('a', 0, 0, 0, 2, 2), b('c', 0, 0, 3, 2, 2), { ...b('t', 10, 11, 0, 2, 1), kind: 'tile' as const }];
    const now = carryOver(getLand('meadow')!, old);
    expect(now).toEqual([{ ...old[0], x: 10, y: 10 }, { ...old[1], x: 10, y: 10 }, { ...old[2], x: 20, y: 21 }]);
    // The lake has a new shape: its old build is not dropped into the water.
    expect(carryOver(getLand('lake')!, old)).toEqual([]);
  });
});
