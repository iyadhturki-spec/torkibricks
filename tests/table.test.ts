import { BRICK, type Brick } from '@/domain/challenges';
import { isLand, onFriend, whyNot } from '@/game/build3d';
import { keepSame } from '@/game/keepSame';

const at = (x: number, y: number, z = 0, more: Partial<Brick> = {}): Brick => ({ id: `${x}-${y}-${z}`, x, y, z, w: 2, d: 2, color: 'red', ...more });

describe('what the table refuses', () => {
  const stands = [{ x: 3, y: 3, layer: 0 }];
  it('never puts a piece on a friend, up to two bricks high', () => {
    expect(onFriend(at(2, 2), stands)).toBe(true);
    expect(onFriend(at(2, 2, 2 * BRICK), stands)).toBe(false);
    expect(onFriend(at(4, 4), stands)).toBe(false);
    expect(whyNot([], at(2, 2), stands)).toBe('busy');
  });
  it('needs studs to grip', () => {
    expect(whyNot([], at(6, 6))).toBeNull();
    expect(whyNot([at(6, 6)], at(6, 6, BRICK))).toBeNull();
    expect(whyNot([at(6, 6, 0, { kind: 'tile' })], at(6, 6, 1))).toBe('smooth');
  });
  it('knows land from bricks', () => {
    expect(isLand('land:r1')).toBe(true);
    expect(isLand('b1')).toBe(false);
    expect(isLand(undefined)).toBe(false);
  });
});

describe('keepSame: what is sent into the phone table', () => {
  it('keeps the old copy when the content is the same, so the scene is not rebuilt', () => {
    type Sent = { bricks: Brick[]; land: Brick[]; picked: string | null };
    const old: Sent = { bricks: [at(1, 1)], land: [at(0, 0)], picked: null };
    const next = keepSame<Sent>(old, { ...(JSON.parse(JSON.stringify(old)) as Sent), picked: 'a' });
    expect(next.bricks).toBe(old.bricks);
    expect(next.land).toBe(old.land);
    expect(next.picked).toBe('a');
  });
  it('takes the new copy when anything changed, and drops what is gone', () => {
    type Sent = { bricks: Brick[]; walk?: { key: number } };
    const old: Sent = { bricks: [at(1, 1)], walk: { key: 1 } };
    const next = keepSame<Sent>(old, { bricks: [at(2, 1)] });
    expect(next.bricks[0].x).toBe(2);
    expect(next.walk).toBeUndefined();
  });
  it('always takes new functions', () => {
    const f = () => 1;
    const g = () => 2;
    expect(keepSame({ f }, { f: g }).f).toBe(g);
  });
});
