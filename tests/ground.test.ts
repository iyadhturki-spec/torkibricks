import type { Brick } from '@/domain/challenges';
import { brushCells, brushed, gather, groundLand, groundPaint, groundWater, MAX_HIGH, NO_GROUND } from '@/game/ground';
import { getLand } from '@/game/quests';

const free = () => false;
const at = (x: number, y: number) => [{ x, y }];

describe('the ground of a world', () => {
  it('a brush covers a square of studs and stays on the table', () => {
    expect(brushCells({ x: 5.7, y: 9.2 }, 32)).toEqual([{ x: 5, y: 9 }, { x: 5, y: 10 }, { x: 6, y: 9 }, { x: 6, y: 10 }]);
    expect(brushCells({ x: 31.9, y: 31.9 }, 32)).toEqual([{ x: 30, y: 30 }, { x: 30, y: 31 }, { x: 31, y: 30 }, { x: 31, y: 31 }]);
    expect(brushCells({ x: 4, y: 4 }, 32, 1)).toEqual([{ x: 4, y: 4 }]);
  });

  it('paint shows flat in its colour, and painting the same again changes nothing', () => {
    const g = brushed(NO_GROUND, at(3, 4), 'road', free);
    expect(groundPaint(g, [])).toEqual([{ x: 3, y: 4, layer: 0, color: 'grey' }]);
    expect(brushed(g, at(3, 4), 'road', free)).toBe(g);
    expect(groundPaint(brushed(g, at(3, 4), 'sand', free), [])).toEqual([{ x: 3, y: 4, layer: 0, color: 'sand' }]);
  });

  it('water appears where it is painted, and sand fills a lake', () => {
    const lake = getLand('lake')!;
    const before = groundWater(NO_GROUND, lake.land, lake.water);
    expect(before).toHaveLength(lake.water.length);
    const filled = groundWater(brushed(NO_GROUND, at(10, 10), 'sand', free), lake.land, lake.water);
    expect(filled).toHaveLength(before.length - 1);
    expect(filled.some((s) => s.x === 10 && s.y === 10)).toBe(false);
    // A pond in the meadow.
    expect(groundWater(brushed(NO_GROUND, at(2, 2), 'water', free), [], [])).toEqual([{ x: 2, y: 2 }]);
    // Water painted on top of a bank is not a pond up there.
    expect(groundWater(brushed(NO_GROUND, at(1, 1), 'water', free), lake.land, [])).toEqual([]);
  });

  it('a hill goes up one brick at a time, in the colour it is painted, and no higher than allowed', () => {
    let g = brushed(NO_GROUND, at(5, 5), 'snow', free);
    for (let i = 0; i < MAX_HIGH + 2; i++) g = brushed(g, at(5, 5), 'raise', free);
    const hill = groundLand(g, []);
    expect(hill).toHaveLength(MAX_HIGH);
    expect(hill.map((b) => b.z)).toEqual([0, 3, 6, 9]);
    expect(hill.every((b) => b.color === 'white' && b.id.startsWith('land:'))).toBe(true);
    // Raised ground shows as blocks, not as flat paint.
    expect(groundPaint(g, [])).toEqual([]);
    for (let i = 0; i < MAX_HIGH; i++) g = brushed(g, at(5, 5), 'lower', free);
    expect(groundLand(g, [])).toEqual([]);
    expect(brushed(g, at(5, 5), 'lower', free)).toBe(g);
  });

  it('a hill on a bank stands on the bank', () => {
    const lake = getLand('lake')!;
    const g = brushed(NO_GROUND, at(1, 1), 'raise', free);
    expect(groundLand(g, lake.land)[0]).toMatchObject({ x: 1, y: 1, z: 3 });
  });

  it('raising a pond turns it into land', () => {
    let g = brushed(NO_GROUND, at(2, 2), 'water', free);
    g = brushed(g, at(2, 2), 'raise', free);
    expect(groundWater(g, [], [])).toEqual([]);
    expect(groundLand(g, [])).toHaveLength(1);
    // And water cannot be painted on a hill.
    expect(brushed(g, at(2, 2), 'water', free)).toBe(g);
  });

  it('nothing is flooded or lifted where a piece stands, but it can be painted around', () => {
    const built: Brick[] = [{ id: 'a', x: 4, y: 4, z: 0, w: 2, d: 2, color: 'red' }];
    const busy = (x: number, y: number) => built.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.d);
    expect(brushed(NO_GROUND, at(4, 4), 'water', busy)).toBe(NO_GROUND);
    expect(brushed(NO_GROUND, at(5, 5), 'raise', busy)).toBe(NO_GROUND);
    expect(brushed(NO_GROUND, at(4, 4), 'road', busy)).not.toBe(NO_GROUND);
    // A brush half on the piece only changes the free studs.
    const g = brushed(NO_GROUND, [{ x: 5, y: 5 }, { x: 6, y: 5 }], 'water', busy);
    expect(Object.keys(g.paint)).toEqual(['6,5']);
  });

  it('called friends gather on the nearest places they can stand', () => {
    const wet = new Set(['10,10', '11,10']);
    const stand = (x: number, y: number) => (wet.has(`${x},${y}`) ? null : 0);
    const spots = gather(stand, { x: 10.4, y: 10.8 }, 32, 5);
    expect(spots).toHaveLength(5);
    expect(new Set(spots.map((s) => `${s.x},${s.y}`)).size).toBe(5);
    for (const s of spots) {
      expect(wet.has(`${s.x},${s.y}`)).toBe(false);
      expect(Math.max(Math.abs(s.x - 10), Math.abs(s.y - 10))).toBeLessThanOrEqual(1);
    }
    // At the very corner they still all find a place on the table.
    for (const s of gather(stand, { x: 0, y: 0 }, 32, 13)) expect(s.x >= 0 && s.y >= 0).toBe(true);
    expect(gather(() => null, { x: 5, y: 5 }, 12, 3)).toEqual([]);
  });
});
