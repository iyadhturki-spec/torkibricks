import { isFree, landing, topUnder, matchedCount, matchesGoal, piecesOf, PLATE, replaced } from '@/game/build3d';
import { LEVELS, modelBricks, WEEKLY } from '@/game/levels';
import type { Brick } from '@/domain/challenges';

const b = (id: string, x: number, y: number, z: number, w: number, d: number, color: Brick['color'] = 'red'): Brick => ({ id, x, y, z: z * 3, w, d, color });

describe('3D table rules', () => {
  it('snaps a piece to the studs under the finger and keeps it on the plate', () => {
    expect(landing([], { color: 'red', w: 4, d: 2 }, { x: 5.2, y: 3.1 })).toMatchObject({ x: 3, y: 2, z: 0 });
    expect(landing([], { color: 'red', w: 4, d: 2 }, { x: 99, y: -5 })).toMatchObject({ x: PLATE - 4, y: 0 });
  });

  it('stacks on whatever is underneath, even when only an edge touches', () => {
    const base = [b('a', 4, 4, 0, 2, 2)];
    expect(landing(base, { color: 'blue', w: 2, d: 2 }, { x: 5, y: 5 }).z).toBe(3);
    // Overhang: the finger is on the brick, and the long piece sticks out past its edge.
    expect(landing(base, { color: 'blue', w: 4, d: 2 }, { x: 5.9, y: 5, brickId: 'a' })).toMatchObject({ x: 4, z: 3 });
    // The finger is on the plate beside the brick: the piece goes beside it, not onto it.
    expect(landing(base, { color: 'blue', w: 4, d: 2 }, { x: 7.4, y: 5 })).toMatchObject({ x: 6, z: 0 });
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
    expect(turned.find((x) => x.id === 'c')).toMatchObject({ w: 4, d: 2, z: 3 });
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
        // The child taps the brick the new one should sit on (or the plate).
        const brickId = topUnder(built, { x: g.x + 3, y: g.y + 3, w: g.w, d: g.d })?.id;
        const spot = landing(built, g, { x: g.x + 3 + g.w / 2, y: g.y + 3 + g.d / 2, brickId });
        built = [...built, { id: g.id, ...spot }];
      }
      expect(matchesGoal(built, goalBricks)).toBe(true);
      expect(matchedCount(built, goalBricks)).toBe(goalBricks.length);
      expect(piecesOf(goalBricks).colors.length).toBeGreaterThan(0);
    }
  });
});

describe('Under a bridge', () => {
  // Two legs with a bridge across them, like the camel.
  const legs = [b('l1', 2, 2, 0, 2, 2), b('l2', 6, 2, 0, 2, 2), b('top', 2, 2, 1, 6, 2, 'yellow')];

  it('a brick tapped onto the plate between the legs goes under the bridge', () => {
    expect(landing(legs, { color: 'red', w: 2, d: 2 }, { x: 5, y: 3 })).toMatchObject({ x: 4, y: 2, z: 0 });
  });

  it('a brick tapped onto the bridge itself lands on top of it', () => {
    expect(landing(legs, { color: 'red', w: 2, d: 2 }, { x: 5, y: 3, brickId: 'top' })).toMatchObject({ x: 4, y: 2, z: 6 });
  });

  it('a brick under the bridge can still be picked up: the bridge rests on its legs, not on it', () => {
    const world = [...legs, b('me', 4, 2, 0, 2, 2)];
    expect(isFree(world, 'me')).toBe(true);
    // With only two legs, taking one away would tip the bridge.
    expect(isFree(legs, 'l1')).toBe(false);
  });

  it('the arrows slide a brick under the bridge instead of lifting it on top', () => {
    const world = [...legs, b('me', 4, 5, 0, 2, 2)];
    let moved = replaced(world, 'me', { dy: -1 });
    moved = replaced(moved, 'me', { dy: -1 });
    moved = replaced(moved, 'me', { dy: -1 });
    expect(moved.find((x) => x.id === 'me')).toMatchObject({ x: 4, y: 2, z: 0 });
  });

  it('a brick slid against a leg climbs onto it only when there is room, and drops when pushed off an edge', () => {
    const world = [b('low', 2, 2, 0, 2, 2), b('me', 4, 2, 0, 2, 2)];
    const up = replaced(world, 'me', { dx: -1 });
    expect(up.find((x) => x.id === 'me')).toMatchObject({ x: 3, z: 3 });
    const off = replaced(up, 'me', { dx: 1 });
    expect(off.find((x) => x.id === 'me')).toMatchObject({ x: 4, z: 0 });
  });

  it('two big bricks go side by side: a tap right beside one does not climb onto it', () => {
    const first = b('y1', 2, 4, 0, 6, 2, 'yellow');
    // The finger is on the plate one stud below the first brick; centred there, the new brick would overlap it.
    const spot = landing([first], { color: 'yellow', w: 6, d: 2 }, { x: 5, y: 6.4 });
    expect(spot).toMatchObject({ x: 2, y: 6, z: 0 });
    // Touching the long side of the first brick does the same.
    expect(landing([first], { color: 'yellow', w: 6, d: 2 }, { x: 5, y: 6.5, brickId: 'y1', side: true })).toMatchObject({ x: 2, y: 6, z: 0 });
    // Pointing at the top of the first brick still stacks.
    expect(landing([first], { color: 'yellow', w: 6, d: 2 }, { x: 5, y: 5, brickId: 'y1' })).toMatchObject({ z: 3 });
  });
});

describe('pieces that must stay on top', () => {
  const { landingOnTop } = require('@/game/build3d');
  // A beam three plates up on a post, like the see-saw: a whole brick fits in the gap under it.
  const beam: Brick[] = [
    { id: 'post', x: 5, y: 5, z: 0, w: 2, d: 2, color: 'grey' },
    { id: 'beam', x: 1, y: 5, z: 3, w: 10, d: 2, color: 'white', kind: 'plate' },
  ];
  const piece = { w: 2, d: 2, color: 'red' as const };
  it('a touch on the table beside the beam slides a brick under it by the usual rule', () => {
    expect(landing(beam, piece, { x: 10, y: 6 }).z).toBe(0);
  });
  it('but lands it on the beam when the table says so', () => {
    expect(landingOnTop(beam, piece, { x: 10, y: 6 }).z).toBe(4);
    expect(landingOnTop(beam, piece, { x: 10, y: 9 }).z).toBe(0);
  });
  it('the arrows climb onto the beam too', () => {
    const all = [...beam, { id: 'b', x: 9, y: 7, z: 0, w: 2, d: 2, color: 'red' as const }];
    expect(replaced(all, 'b', { dy: -1 }, PLATE, true).find((x) => x.id === 'b')!.z).toBe(4);
    expect(replaced(all, 'b', { dy: -1 }).find((x) => x.id === 'b')!.z).toBe(0);
  });
});
