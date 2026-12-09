import { makeRounds, placeable, ROUNDS_PER_LEVEL, specOf, starsFor, tray, tryPlace } from '@/game/engine';
import { ISLANDS, LEVELS, modelBricks, WEEKLY } from '@/game/levels';
import { doneOnIsland, isOpen, skillSummary } from '@/game/progress';

jest.mock('@/data/storage', () => {
  const { memoryStorage } = require('@/data/storage.types');
  return { storage: memoryStorage(), secure: memoryStorage() };
});

describe('Islands and levels', () => {
  it('gives every playable island one build brick per level', () => {
    for (const island of ISLANDS.filter((i) => !i.soon)) {
      expect(island.build.length).toBe(island.levels.length);
    }
  });

  it('builds every big model from the ground up without overlaps', () => {
    for (const island of ISLANDS) {
      const placed = new Set<string>();
      for (const b of island.build) {
        expect(placeable(island.build, placed).map((x) => x.id)).toContain(b.id);
        placed.add(b.id);
      }
      for (const a of island.build) {
        for (const b of island.build) {
          if (a === b || a.z !== b.z) continue;
          const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d;
          expect(overlap).toBe(false);
        }
      }
    }
  });

  it('has a model for every build level', () => {
    for (const level of [...LEVELS, WEEKLY]) {
      if (level.kind === 'copy' || level.kind === 'flash') expect(modelBricks(level.model!).length).toBeGreaterThan(2);
    }
  });
});

describe('Choice games', () => {
  it('makes five rounds with exactly one right answer among distinct options', () => {
    for (const level of LEVELS.filter((l) => l.kind !== 'copy' && l.kind !== 'flash')) {
      const rounds = makeRounds(level.kind, level.tier, level.id);
      expect(rounds).toHaveLength(ROUNDS_PER_LEVEL);
      for (const round of rounds) {
        expect(round.options.length).toBeGreaterThanOrEqual(3);
        expect(round.answer).toBeGreaterThanOrEqual(0);
        expect(round.answer).toBeLessThan(round.options.length);
        const shape = (o: (typeof round.options)[number]) =>
          o.type === 'number' ? `n${o.value}` : o.bricks.map((b) => `${b.x},${b.y},${b.z},${b.w},${b.d},${b.color}`).join('|');
        const right = shape(round.options[round.answer]);
        const twins = round.options.filter((o) => shape(o) === right).length;
        // "Odd one out" has three twins of the wrong answer, never of the right one.
        expect(twins).toBe(1);
      }
    }
  });

  it('plays the same level the same way every time', () => {
    const strip = (rounds: ReturnType<typeof makeRounds>) => rounds.map((r) => [r.answer, r.say]);
    expect(strip(makeRounds('count', 2, 'space-9'))).toEqual(strip(makeRounds('count', 2, 'space-9')));
  });

  it('adds up', () => {
    for (const round of makeRounds('count', 2, 'x', 30)) {
      const { a, b } = round.say.params as { a: number; b: number };
      const right = round.options[round.answer];
      expect(right.type === 'number' && right.value).toBe(a + b);
    }
  });
});

describe('Build games', () => {
  it('can finish every model by always taking a right brick from the tray', () => {
    for (const level of [...LEVELS, WEEKLY].filter((l) => l.model)) {
      const model = modelBricks(level.model!);
      const guided = level.tier === 1;
      const placed = new Set<string>();
      while (placed.size < model.length) {
        const options = tray(model, placed, guided, 7);
        expect(options.length).toBeGreaterThanOrEqual(3);
        const hits = options.map((o) => tryPlace(model, placed, guided, o)).filter(Boolean);
        expect(hits.length).toBeGreaterThanOrEqual(1);
        if (guided) expect(hits.length).toBe(1);
        placed.add(hits[0]!.id);
      }
    }
  });

  it('never accepts a brick that is not in the model', () => {
    const model = modelBricks('tower');
    expect(tryPlace(model, new Set(), true, { ...specOf(model[0]), color: 'purple' })).toBeNull();
  });

  it('gives three stars for no mistakes', () => {
    expect([starsFor(0), starsFor(2), starsFor(5)]).toEqual([3, 2, 1]);
  });
});

describe('Progress', () => {
  it('opens levels one at a time and counts pieces', () => {
    expect(isOpen({}, 'space-1')).toBe(true);
    expect(isOpen({}, 'space-2')).toBe(false);
    expect(isOpen({ 'space-1': 2 }, 'space-2')).toBe(true);
    expect(doneOnIsland({ 'space-1': 2, 'ocean-1': 3 }, 'space')).toBe(1);
    expect(skillSummary({ 'space-1': 3 }).find((s) => s.skill === 'spatial')?.won).toBe(1);
  });
});
