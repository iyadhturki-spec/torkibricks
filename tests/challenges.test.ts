import { bricksUpTo, CHALLENGES, overlappingBricks, sizeLabel, unsupportedBricks } from '@/domain/challenges';
import { drawOrder } from '@/domain/iso';
import { ar } from '@/i18n/ar';
import { en } from '@/i18n/en';

describe('Challenge library', () => {
  it('has ten original models across three levels', () => {
    expect(CHALLENGES).toHaveLength(15);
    expect(new Set(CHALLENGES.map((c) => c.level))).toEqual(new Set([1, 2, 3]));
  });

  it.each(CHALLENGES.map((c) => [c.id, c] as const))('%s can really be built: every brick is supported and none overlap', (_, c) => {
    expect(unsupportedBricks(c)).toEqual([]);
    expect(overlappingBricks(c)).toEqual([]);
    expect(c.steps.flat().sort()).toEqual(c.bricks.map((b) => b.id).sort());
  });

  it.each(CHALLENGES.map((c) => [c.id, c] as const))('%s has a name in English and Arabic', (id) => {
    expect((en.challenges as Record<string, string>)[id]).toBeTruthy();
    expect((ar.challenges as Record<string, string>)[id]).toBeTruthy();
  });

  it('highlights only the bricks added in the current step', () => {
    const tower = CHALLENGES[0];
    const atTwo = bricksUpTo(tower, 1);
    expect(atTwo).toHaveLength(2);
    expect(atTwo.filter((i) => i.isNew)).toHaveLength(1);
  });

  it('names sizes the way builders say them', () => {
    expect(sizeLabel({ id: 'x', x: 0, y: 0, z: 0, w: 4, d: 2, color: 'red' })).toBe('2x4');
  });

  it('draws bricks back to front and bottom to top', () => {
    for (const c of CHALLENGES) {
      const order = drawOrder(c.bricks.map((brick) => ({ brick }))).map((i) => i.brick);
      expect(order).toHaveLength(c.bricks.length);
      order.forEach((later, i) => {
        for (const earlier of order.slice(0, i)) {
          // nothing drawn earlier may sit directly on top of something drawn later
          const onTop = earlier.z > later.z && earlier.x < later.x + later.w && later.x < earlier.x + earlier.w && earlier.y < later.y + later.d && later.y < earlier.y + earlier.d;
          expect(onTop).toBe(false);
        }
      });
    }
  });
});
