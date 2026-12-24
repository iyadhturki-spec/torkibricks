import { KIND_SIZES } from '@/game/catalogue';
import { BIG_BUILDS, getGuided, GUIDED, piecesIn } from '@/game/bigbuilds';
import { collides, holds, PLATE } from '@/game/build3d';
import { lookOf, offer, places, resume, stepNow } from '@/game/guide';
import { toModel } from '@/game/shelf';
import { ar } from '@/i18n/ar';
import { en } from '@/i18n/en';

const real = (b: { w: number; d: number; kind?: keyof typeof KIND_SIZES }) => KIND_SIZES[b.kind ?? 'brick'].some(([s, l]) => s === Math.min(b.w, b.d) && l === Math.max(b.w, b.d));

describe('guided builds', () => {
  test.each(BIG_BUILDS.map((g) => [g.id, g] as const))('%s: every piece is a real piece, on the table, and shares no space', (_, g) => {
    const all = piecesIn(g);
    for (const b of all) {
      expect({ id: b.id, real: real(b) }).toEqual({ id: b.id, real: true });
      expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= PLATE && b.y + b.d <= PLATE).toBe(true);
      expect({ id: b.id, hit: collides(all, b, b.id) }).toEqual({ id: b.id, hit: false });
    }
  });

  test.each(GUIDED.map((g) => [g.id, g] as const))('%s: can be built from start to finish by choosing any offered piece', (_, g) => {
    const placed = new Set<string>();
    const total = piecesIn(g).length;
    for (let guard = 0; placed.size < total; guard++) {
      expect(guard).toBeLessThan(total + 1);
      // The last piece on offer, so the order in the list is never relied on.
      const open = offer(g, placed).flatMap((o) => places(g, placed, o.look));
      expect({ step: stepNow(g, placed), stuck: open.length === 0 }).toEqual({ step: stepNow(g, placed), stuck: false });
      const b = open[open.length - 1];
      expect(holds(piecesIn(g).filter((x) => placed.has(x.id)), b)).toBe(true);
      placed.add(b.id);
    }
    expect(stepNow(g, placed)).toBe(g.steps.length);
  });

  test('every big build has a name in both languages', () => {
    for (const g of BIG_BUILDS) {
      expect(en.game.guide.names).toHaveProperty(g.id);
      expect(ar.game.guide.names).toHaveProperty(g.id);
    }
  });

  test('there are easy, medium and hard ones, and each kind of piece is used', () => {
    expect(new Set(BIG_BUILDS.map((g) => g.level)).size).toBe(3);
    expect(BIG_BUILDS.length).toBeGreaterThanOrEqual(12);
    const used = new Set(BIG_BUILDS.flatMap(piecesIn).map((b) => b.kind ?? 'brick'));
    for (const k of Object.keys(KIND_SIZES)) expect(used).toContain(k);
  });

  test('equal pieces are offered together, whichever way they lie', () => {
    const g = getGuided('cake')!;
    const first = new Set(g.steps[0].map((b) => b.id));
    expect(offer(g, new Set())).toHaveLength(1);
    expect(offer(g, first)).toEqual([expect.objectContaining({ count: 2 })]);
    expect(lookOf({ ...g.steps[1][0], w: 4, d: 2 })).toBe(lookOf(g.steps[1][0]));
  });

  test('a saved build opens where it was, whole steps only, and a broken save starts again', () => {
    const g = getGuided('cake')!;
    const saved = [g.steps[0][0].id, g.steps[1][0].id];
    expect([...resume(g, JSON.stringify(saved))]).toEqual([g.steps[0][0].id]);
    expect(resume(g, 'nonsense').size).toBe(0);
    expect(resume(g, null).size).toBe(0);
  });

  test('a finished model can stand on the shelf', () => {
    const m = toModel(piecesIn(getGuided('castle')!));
    expect(m).toHaveLength(piecesIn(getGuided('castle')!).length);
    expect(Math.min(...m.map((p) => p.x))).toBe(0);
  });
});
