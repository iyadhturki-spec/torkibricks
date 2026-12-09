import { isFree, landing, matchedCount, matchesGoal, piecesOf, PLATE, replaced } from '@/game/build3d';
import { LEVELS, modelBricks, WEEKLY } from '@/game/levels';
import type { Brick } from '@/domain/challenges';

const b = (id: string, x: number, y: number, z: number, w: number, d: number, color: Brick['color'] = 'red'): Brick => ({ id, x, y, z, w, d, color });

describe('3D table rules', () => {
  it('snaps a piece to the studs under the finger and keeps it on the plate', () => {
    expect(landing([], { color: 'red', w: 4, d: 2 }, { x: 5.2, y: 3.1 })).toMatchObject({ x: 3, y: 2, z: 0 });
    expect(landing([], { color: 'red', w: 4, d: 2 }, { x: 99, y: -5 })).toMatchObject({ x: PLATE - 4, y: 0 });
  });

  it('stacks on whatever is underneath, even when only an edge touches', () => {
    const base = [b('a', 4, 4, 0, 2, 2)];
    expect(landing(base, { color: 'blue', w: 2, d: 2 }, { x: 5, y: 5 }).z).toBe(1);
    // Overhang: only one column of studs is shared.
    expect(landing(base, { color: 'blue', w: 4, d: 2 }, { x: 7.4, y: 5 })).toMatchObject({ x: 5, z: 1 });
    // Beside it: back on the plate.
    expect(landing(base, { color: 'blue', w: 2, d: 2 }, { x: 7.2, y: 5 })).toMatchObject({ x: 6, z: 0 });
  });

  it('only lets go of bricks with nothing on top', () => {
    const tower = [b('a', 0, 0, 0, 2, 2), b('c', 0, 0, 1, 2, 2)];
    expect(isFree(tower, 'a')).toBe(false);
    expect(isFree(tower, 'c')).toBe(true);
    expect(replaced(tower, 'a', { dx: 1 })).toBe(tower);
  });

  it('slides and turns a brick, dropping it at its new place', () => {
    const tower = [b('a', 0, 0, 0, 2, 2), b('c', 0, 0, 1, 2, 4)];
    const slid = replaced(tower, 'c', { dx: 2 });
    expect(slid.find((x) => x.id === 'c')).toMatchObject({ x: 2, z: 0 });
    const turned = replaced(tower, 'c', { turn: true });
    expect(turned.find((x) => x.id === 'c')).toMatchObject({ w: 4, d: 2, z: 1 });
  });
});

describe('Matching a goal', () => {
  const goal = [b('g1', 0, 0, 0, 4, 2, 'green'), b('g2', 1, 0, 1, 2, 2, 'red')];

  it('accepts the same build anywhere on the plate and facing any way', () => {
    expect(matchesGoal([b('1', 5, 6, 0, 4, 2, 'green'), b('2', 6, 6, 1, 2, 2, 'red')], goal)).toBe(true);
    expect(matchesGoal([b('1', 3, 3, 0, 2, 4, 'green'), b('2', 3, 4, 1, 2, 2, 'red')], goal)).toBe(true);
  });

  it('rejects a wrong colour, a shifted brick or a missing brick', () => {
    expect(matchesGoal([b('1', 5, 6, 0, 4, 2, 'green'), b('2', 6, 6, 1, 2, 2, 'blue')], goal)).toBe(false);
    expect(matchesGoal([b('1', 5, 6, 0, 4, 2, 'green'), b('2', 5, 6, 1, 2, 2, 'red')], goal)).toBe(false);
    expect(matchesGoal([b('1', 5, 6, 0, 4, 2, 'green')], goal)).toBe(false);
  });

  it('counts the bricks already in place', () => {
    expect(matchedCount([b('1', 5, 6, 0, 4, 2, 'green')], goal)).toBe(1);
    expect(matchedCount([b('1', 5, 6, 0, 4, 2, 'green'), b('2', 5, 6, 1, 2, 2, 'red')], goal)).toBe(1);
    expect(matchedCount([], goal)).toBe(0);
  });

  it('every level model can be built by dropping its bricks in order', () => {
    for (const level of [...LEVELS, WEEKLY].filter((l) => l.model)) {
      const goalBricks = modelBricks(level.model!);
      let built: Brick[] = [];
      for (const g of goalBricks) {
        const spot = landing(built, g, { x: g.x + 3 + g.w / 2, y: g.y + 3 + g.d / 2 });
        built = [...built, { id: g.id, ...spot }];
      }
      expect(matchesGoal(built, goalBricks)).toBe(true);
      expect(matchedCount(built, goalBricks)).toBe(goalBricks.length);
      expect(piecesOf(goalBricks).colors.length).toBeGreaterThan(0);
    }
  });
});
