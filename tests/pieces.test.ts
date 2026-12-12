import { BRICK, fromLayers, hasStuds, heightOf, topOf, type Brick, type PieceKind } from '@/domain/challenges';
import { openStuds } from '@/domain/iso';
import { brick as brickColors } from '@/design/tokens';
import { collides, fills, holds, landing, matchesGoal, settleLayer, turned } from '@/game/build3d';
import { KIND_SIZES, KINDS } from '@/game/catalogue';
import { ALL_COLORS } from '@/game/quests';
import { ar } from '@/i18n/ar';
import { en } from '@/i18n/en';

let n = 0;
const p = (kind: PieceKind, x: number, y: number, z: number, w: number, d: number): Brick => ({ id: `p${n++}`, x, y, z, w, d, color: 'red', kind });

describe('the parts catalogue', () => {
  it('three plates are as tall as one brick', () => {
    expect(heightOf({ kind: 'plate' }) * 3).toBe(heightOf({}));
    expect(heightOf({ kind: 'tile' })).toBe(1);
    expect(BRICK).toBe(3);
    expect(fromLayers([{ z: 2 }])).toEqual([{ z: 6 }]);
  });

  it('every kind has sizes, a height and a name in both languages', () => {
    for (const kind of KINDS) {
      expect(KIND_SIZES[kind].length).toBeGreaterThan(0);
      expect(heightOf({ kind })).toBeGreaterThan(0);
      for (const [short, long] of KIND_SIZES[kind]) expect(short).toBeLessThanOrEqual(long);
      expect((en.game.b3d.kinds as Record<string, string>)[kind]).toBeTruthy();
      expect((ar.game.b3d.kinds as Record<string, string>)[kind]).toBeTruthy();
    }
  });

  it('every colour is drawn and has a name in both languages', () => {
    expect(ALL_COLORS).toHaveLength(24);
    expect(new Set(ALL_COLORS).size).toBe(24);
    for (const c of ALL_COLORS) {
      expect(brickColors[c]).toBeTruthy();
      expect(JSON.stringify(en)).toContain(`"${c}":`);
      expect(JSON.stringify(ar)).toContain(`"${c}":`);
    }
  });
});

describe('what stacks on what', () => {
  it('a plate lands one plate up, and three plates make the height of a brick', () => {
    const base = [p('plate', 4, 4, 0, 2, 2)];
    const second = landing(base, { color: 'blue', w: 2, d: 2, kind: 'plate' }, { x: 5, y: 5, brickId: base[0].id });
    expect(second).toMatchObject({ z: 1, kind: 'plate' });
    const brickOnPlate = landing(base, { color: 'blue', w: 2, d: 2 }, { x: 5, y: 5, brickId: base[0].id });
    expect(brickOnPlate.z).toBe(1);
    expect(topOf({ ...brickOnPlate })).toBe(4);
  });

  it('tiles, slopes and fences are smooth on top: nothing grips there', () => {
    for (const kind of ['tile', 'slope', 'fence'] as const) {
      const base = [p(kind, 4, 4, 0, 1, 2)];
      expect(hasStuds(base[0])).toBe(false);
      expect(holds(base, { x: 4, y: 4, z: topOf(base[0]), w: 1, d: 2 })).toBe(false);
      expect(openStuds(base[0], base)).toHaveLength(0);
    }
    for (const kind of ['brick', 'plate', 'round', 'arch', 'panel', 'window', 'door'] as const) {
      const base = [p(kind, 4, 4, 0, 1, 3)];
      expect(holds(base, { x: 4, y: 4, z: topOf(base[0]), w: 1, d: 3 })).toBe(true);
    }
  });

  it('a piece grips when only part of it is on studs, and never in thin air', () => {
    const base = [p('brick', 4, 4, 0, 2, 2), p('tile', 6, 4, 0, 2, 2)];
    // Half on the brick, half out in the air: the studs hold it.
    expect(holds(base, { x: 5, y: 4, z: 3, w: 2, d: 2 })).toBe(true);
    // On the table everything holds.
    expect(holds([], { x: 0, y: 0, z: 0, w: 2, d: 2 })).toBe(true);
    // Floating beside the brick: nothing under it.
    expect(holds(base, { x: 9, y: 4, z: 3, w: 2, d: 2 })).toBe(false);
    // Over the tile only, one plate up: smooth.
    expect(holds(base, { x: 6, y: 4, z: 1, w: 2, d: 2 })).toBe(false);
  });

  it('an arch is hollow between its legs, and so is a door', () => {
    const arch = p('arch', 2, 2, 0, 4, 1);
    const cells = fills(arch);
    // Two legs from the table up, and the span only as the top plate.
    expect(cells.filter((c) => c.from === 0).map((c) => c.x)).toEqual([2, 5]);
    expect(cells.filter((c) => c.from > 0).every((c) => c.to === topOf(arch) && c.from === topOf(arch) - 1)).toBe(true);
    // A 1x2 plate slides through under it; a brick is too tall.
    expect(collides([arch], { x: 3, y: 2, z: 0, w: 2, d: 1, kind: 'plate' })).toBe(false);
    expect(collides([arch], { x: 3, y: 2, z: 0, w: 2, d: 1 })).toBe(true);
    // A door frame is three bricks high, so a whole brick fits in the doorway.
    const door = p('door', 2, 6, 0, 3, 1);
    expect(collides([door], { x: 3, y: 6, z: 0, w: 1, d: 1 })).toBe(false);
    expect(collides([door], { x: 2, y: 6, z: 0, w: 1, d: 1 })).toBe(true);
  });

  it('a piece pushed into another settles on top of it, at the plate where it fits', () => {
    const base = [p('plate', 4, 4, 0, 2, 2), p('brick', 4, 6, 0, 2, 2)];
    expect(settleLayer(base, { x: 4, y: 4, w: 2, d: 2 }, 0)).toBe(1);
    expect(settleLayer(base, { x: 4, y: 5, w: 2, d: 2 }, 0)).toBe(3);
    expect(settleLayer(base, { x: 8, y: 8, w: 2, d: 2 }, 0)).toBe(0);
  });

  it('wall pieces are two bricks high and a door three', () => {
    expect(heightOf({ kind: 'panel' })).toBe(2 * BRICK);
    expect(heightOf({ kind: 'window' })).toBe(2 * BRICK);
    expect(heightOf({ kind: 'door' })).toBe(3 * BRICK);
  });

  it('turning a slope turns the side it runs down to', () => {
    const slope = { color: 'red' as const, w: 2, d: 1, kind: 'slope' as const, face: 0 as const };
    expect(turned(slope)).toMatchObject({ w: 1, d: 2, face: 1 });
    expect(turned(turned(turned(turned(slope))))).toMatchObject({ w: 2, d: 1, face: 0 });
    // An ordinary brick has no face to turn.
    expect(turned({ color: 'red', w: 2, d: 1 })).toEqual({ color: 'red', w: 1, d: 2 });
  });

  it('a model made with a plate is not matched by a brick', () => {
    const goal = [p('brick', 0, 0, 0, 2, 2), p('plate', 0, 0, 3, 2, 2)];
    const same = [p('brick', 5, 5, 0, 2, 2), p('plate', 5, 5, 3, 2, 2)];
    const wrong = [p('brick', 5, 5, 0, 2, 2), p('brick', 5, 5, 3, 2, 2)];
    expect(matchesGoal(same, goal)).toBe(true);
    expect(matchesGoal(wrong, goal)).toBe(false);
  });
});
