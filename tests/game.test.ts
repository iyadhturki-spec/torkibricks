import { CHOICE_KINDS, makeRounds, placeable, ROUNDS_PER_LEVEL, specOf, starsFor, tray, tryPlace } from '@/game/engine';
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

const shape = (o: ReturnType<typeof makeRounds>[number]['options'][number]) =>
  o.type === 'number'
    ? `n${o.value}`
    : o.type === 'top'
      ? `t${o.size}:${o.cells.map((c) => `${c.x},${c.y},${c.color}`).sort().join('|')}`
      : o.bricks.map((b) => `${b.x},${b.y},${b.z},${b.w},${b.d},${b.color}`).sort().join('|');

describe('Choice games', () => {
  it('every kind, at every step of difficulty, has one right answer that no other option equals', () => {
    for (const kind of CHOICE_KINDS) {
      for (const tier of [1, 2, 3] as const) {
        for (let seed = 0; seed < 40; seed++) {
          for (const round of makeRounds(kind, tier, `${kind}-${tier}-${seed}`)) {
            const where = `${kind} ${tier} ${seed}`;
            expect([where, round.options.length >= 3]).toEqual([where, true]);
            const right = shape(round.options[round.answer]);
            expect([where, round.options.filter((o) => shape(o) === right).length]).toEqual([where, 1]);
            for (const o of round.options) {
              if (o.type === 'number') expect([where, o.value > 0]).toEqual([where, true]);
              if (o.type === 'bricks') expect([where, o.bricks.length > 0 && o.bricks.every((b) => b.w > 0 && b.d > 0)]).toEqual([where, true]);
              if (o.type === 'top') expect([where, o.cells.every((c) => c.x >= 0 && c.y >= 0 && c.x < o.size && c.y < o.size)]).toEqual([where, true]);
            }
          }
        }
      }
    }
  });

  it('makes five rounds with exactly one right answer among distinct options', () => {
    for (const level of LEVELS.filter((l) => l.kind !== 'copy' && l.kind !== 'flash')) {
      const rounds = makeRounds(level.kind, level.tier, level.id);
      expect(rounds).toHaveLength(ROUNDS_PER_LEVEL);
      for (const round of rounds) {
        expect(round.options.length).toBeGreaterThanOrEqual(3);
        expect(round.answer).toBeGreaterThanOrEqual(0);
        expect(round.answer).toBeLessThan(round.options.length);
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
  it('opens levels in turn, lets a child leave one behind, and counts pieces', () => {
    expect(isOpen({}, 'space-1')).toBe(true);
    expect(isOpen({}, 'space-2')).toBe(true);
    expect(isOpen({}, 'space-3')).toBe(false);
    expect(isOpen({ 'space-2': 1 }, 'space-3')).toBe(true);
    expect(isOpen({ 'space-2': 1 }, 'space-4')).toBe(false);
    expect(isOpen({ 'space-1': 2 }, 'space-2')).toBe(true);
    expect(doneOnIsland({ 'space-1': 2, 'ocean-1': 3 }, 'space')).toBe(1);
    expect(skillSummary({ 'space-1': 3 }).find((s) => s.skill === 'spatial')?.won).toBe(1);
  });
});

describe('School islands, practice and rewards', () => {
  const { overlappingBricks, unsupportedBricks } = require('@/domain/challenges');
  const { practiceLevel, getLevel } = require('@/game/levels');
  const { nextStreak, stickers, SKILL_ITEMS } = require('@/game/progress');
  const { SKILLS } = require('@/game/types');
  const en = require('@/i18n/en').en;
  const ar = require('@/i18n/ar').ar;

  it('opens all six islands with twelve levels each', () => {
    expect(ISLANDS.filter((i) => !i.soon).map((i) => i.id)).toEqual(['space', 'ocean', 'desert', 'jungle', 'city', 'snow']);
    for (const island of ISLANDS) expect(island.levels).toHaveLength(12);
  });

  it('draws big builds that could really stand', () => {
    for (const island of ISLANDS) {
      expect(overlappingBricks({ bricks: island.build })).toEqual([]);
      expect(unsupportedBricks({ bricks: island.build, steps: island.build.map((b) => [b.id]) })).toEqual([]);
    }
  });

  it('uses every game kind somewhere on the islands', () => {
    const used = new Set(LEVELS.map((l) => l.kind));
    for (const kind of CHOICE_KINDS) expect(used.has(kind)).toBe(true);
  });

  it('has words in both languages for every kind, skill and build', () => {
    for (const lang of [en, ar]) {
      for (const kind of [...CHOICE_KINDS, 'copy', 'flash']) expect(lang.game.kinds[kind]).toBeTruthy();
      for (const skill of SKILLS) {
        expect(lang.game.skills.names[skill]).toBeTruthy();
        expect(lang.game.skills.about[skill]).toBeTruthy();
        expect(lang.game.skills.atSchool[skill]).toBeTruthy();
      }
      for (const island of ISLANDS) expect(lang.game.builds[island.id]).toBeTruthy();
    }
  });

  it('has a sentence in both languages for every question the games can ask', () => {
    for (const kind of CHOICE_KINDS) {
      for (const tier of [1, 2, 3] as const) {
        for (const round of makeRounds(kind, tier, `words-${kind}-${tier}`, 30)) {
          const key = round.say.key.replace('game.say.', '');
          for (const lang of [en, ar]) expect(lang.game.say[key] ?? lang.game.say[`${key}_other`]).toBeTruthy();
        }
      }
    }
  });

  it('makes a practice level for any choice game and step, and nothing else', () => {
    expect(practiceLevel('practice-half-3')).toMatchObject({ kind: 'half', tier: 3, island: 'practice' });
    expect(getLevel('practice-mirror-1')?.kind).toBe('mirror');
    expect(practiceLevel('practice-copy-1')).toBeUndefined();
    expect(practiceLevel('practice-half-4')).toBeUndefined();
  });

  it('changes the weekly challenge every Monday and only uses real models', () => {
    const { weeklyLevel, weekNumber, WEEKLY_MODELS } = require('@/game/levels');
    const { CHALLENGES } = require('@/domain/challenges');
    // Sunday 6 and Monday 7 December 2026.
    expect(weekNumber(new Date(2026, 11, 7))).toBe(weekNumber(new Date(2026, 11, 6)) + 1);
    expect(weeklyLevel(new Date(2026, 11, 7)).id).toBe(weeklyLevel(new Date(2026, 11, 13)).id);
    expect(weeklyLevel(new Date(2026, 11, 14)).model).not.toBe(weeklyLevel(new Date(2026, 11, 7)).model);
    for (const id of WEEKLY_MODELS) expect(CHALLENGES.some((c: { id: string }) => c.id === id)).toBe(true);
  });

  it('counts days in a row', () => {
    expect(nextStreak('', 0, '2026-12-10')).toBe(1);
    expect(nextStreak('2026-12-10', 1, '2026-12-10')).toBe(1);
    expect(nextStreak('2026-12-09', 3, '2026-12-10')).toBe(4);
    expect(nextStreak('2026-12-07', 3, '2026-12-10')).toBe(1);
    expect(nextStreak('2026-12-31', 2, '2027-01-01')).toBe(3);
  });

  it('gives a sticker only for a finished island, world or picture set', () => {
    expect(stickers({}).filter((s: { earned: boolean }) => s.earned)).toEqual([]);
    expect(stickers({})).toHaveLength(17);
    const real = Object.fromEntries(['tower', 'stairs', 'tree', 'boat', 'camel'].map((id) => [`real-${id}`, 3]));
    expect(stickers(real).find((s: { id: string }) => s.id === 'real').earned).toBe(true);
    expect(stickers({ 'real-tower': 3 }).find((s: { id: string }) => s.id === 'real').earned).toBe(false);
    const desert = Object.fromEntries(ISLANDS.find((i) => i.id === 'desert')!.levels.map((l) => [l.id, 1]));
    expect(stickers(desert).filter((s: { earned: boolean }) => s.earned).map((s: { id: string }) => s.id)).toEqual(['island-desert']);
    const journey = { 'story-river': 3, 'story-cliff': 3 };
    expect(stickers(journey).some((s: { earned: boolean }) => s.earned)).toBe(false);
    expect(stickers({ ...journey, 'story-hill': 3 }).find((s: { id: string }) => s.id === 'world-journey').earned).toBe(true);
  });

  it('hides the picture in memory rounds and never offers two right answers', () => {
    for (const tier of [1, 2, 3] as const) {
      for (const round of makeRounds('recall', tier, `recall-${tier}`, 40)) {
        expect(round.hideMs).toBeGreaterThan(1000);
        expect(JSON.stringify(shape(round.options[round.answer]))).toBe(JSON.stringify(shape(round.show!)));
      }
    }
  });

  it('lists the real bricks a model needs', () => {
    const { partsList, CHALLENGES } = require('@/domain/challenges');
    const camel = CHALLENGES.find((c: { id: string }) => c.id === 'camel');
    const parts = partsList(camel.bricks);
    expect(parts.reduce((n: number, p: { count: number }) => n + p.count, 0)).toBe(camel.bricks.length);
    expect(parts[0]).toEqual({ color: 'yellow', a: 2, b: 6, count: 1 });
    expect(parts.find((p: { color: string; a: number; b: number }) => p.color === 'orange' && p.a === 1 && p.b === 2).count).toBe(4);
  });

  it('describes play without judging it', () => {
    const { report, stageOf } = require('@/game/progress');
    expect([stageOf(0, 10), stageOf(2, 10), stageOf(5, 10), stageOf(8, 10)]).toEqual(['none', 'started', 'growing', 'strong']);
    const empty = report({});
    expect(empty.won).toBe(0);
    expect(empty.strongest).toEqual([]);
    const some = report({ 'story-river': 3, 'story-cliff': 2 });
    expect(some.won).toBe(2);
    expect(some.stars).toBe(5);
    expect(some.strongest).toEqual(['sequence']);
    expect(some.next).not.toContain('sequence');
  });

  it('picks a natural voice in the right language', () => {
    const { bestVoice } = require('@/game/speak');
    const voices = [{ lang: 'en-GB', name: 'Daniel' }, { lang: 'en-US', name: 'Plain' }, { lang: 'en-US', name: 'Ava (Enhanced)' }, { lang: 'ar-SA', name: 'Majed' }];
    expect(bestVoice(voices, 'en').name).toBe('Ava (Enhanced)');
    expect(bestVoice(voices, 'ar').name).toBe('Majed');
    expect(bestVoice([], 'ar')).toBeUndefined();
  });

  it('gives every skill something to win', () => {
    for (const skill of SKILLS) expect(SKILL_ITEMS.some((i: { skill: string }) => i.skill === skill)).toBe(true);
    expect(skillSummary({ 'story-river': 3, 'pic-duck': 2 }).filter((s) => s.won).map((s) => s.skill)).toEqual(['sequence', 'motor']);
  });
});
