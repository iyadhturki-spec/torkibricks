import type { Brick } from '@/domain/challenges';
import { joined, modelSize, stamp, toModel } from '@/game/shelf';

const b = (id: string, x: number, y: number, z: number, w: number, d: number, kind?: Brick['kind']): Brick => ({ id, x, y, z, w, d, color: 'red', ...(kind ? { kind } : {}) });
const name = (i: number) => `n${i}`;

describe('the shelf of own models', () => {
  const house = [b('a', 10, 10, 0, 2, 4), b('c', 10, 10, 3, 2, 2), b('t', 10, 12, 3, 2, 2, 'tile'), b('far', 20, 20, 0, 2, 2), b('beside', 12, 10, 0, 2, 2)];

  it('a model is what is pressed together, not what only stands beside it', () => {
    expect(joined(house, 'c').map((p) => p.id).sort()).toEqual(['a', 'c', 't']);
    expect(joined(house, 'far').map((p) => p.id)).toEqual(['far']);
    expect(joined(house, 'nobody')).toEqual([]);
  });

  it('a model is written from its own corner and keeps kinds and colours', () => {
    const model = toModel(joined(house, 'a'));
    expect(model).toEqual([
      { x: 0, y: 0, z: 0, w: 2, d: 4, color: 'red' },
      { x: 0, y: 0, z: 3, w: 2, d: 2, color: 'red' },
      { x: 0, y: 2, z: 3, w: 2, d: 2, color: 'red', kind: 'tile' },
    ]);
    expect(modelSize(model)).toEqual({ w: 2, d: 4, h: 6 });
  });

  it('stamps on the table, piece for piece, with new names', () => {
    const model = toModel(joined(house, 'a'));
    const put = stamp([], model, { x: 5, y: 6 }, 32, name)!;
    expect(put.map((p) => p.id)).toEqual(['n0', 'n1', 'n2']);
    expect(put[0]).toMatchObject({ x: 4, y: 4, z: 0 });
    expect(toModel(put)).toEqual(model);
  });

  it('stays on the table at the edge and stands on what is there', () => {
    const model = toModel(joined(house, 'a'));
    expect(stamp([], model, { x: 31.9, y: 31.9 }, 32, name)![0]).toMatchObject({ x: 30, y: 28 });
    // On a 2x4 brick it goes one brick up.
    const put = stamp([b('base', 4, 4, 0, 2, 4)], model, { x: 5, y: 6 }, 32, name)!;
    expect(put[0]).toMatchObject({ x: 4, y: 4, z: 3 });
    // Stamped twice at the same spot, the second copy stands on the first where it can hold: on the studs, though the tile beside is smooth.
    const twice = stamp(put, model, { x: 5, y: 6 }, 32, name)!;
    expect(twice[0].z).toBe(9);
  });

  it('is refused where it would not grip, or does not fit the table', () => {
    const one = toModel([b('x', 0, 0, 0, 2, 2)]);
    expect(stamp([b('smooth', 4, 4, 0, 2, 2, 'tile')], one, { x: 5, y: 5 }, 32, name)).toBeNull();
    expect(stamp([], toModel([b('long', 0, 0, 0, 14, 1)]), { x: 5, y: 5 }, 12, name)).toBeNull();
    expect(stamp([], [], { x: 5, y: 5 }, 12, name)).toBeNull();
  });
});
