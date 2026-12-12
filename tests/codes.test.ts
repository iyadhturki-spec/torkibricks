import { brick } from '@/design/tokens';
import { KINDS } from '@/game/catalogue';
import { buildCode, CODE_COLORS, CODE_KINDS, gateQuestion, missionCode, readBuild, readMission, tidy } from '@/game/codes';
import { emptyDraft, type Draft } from '@/game/editor';
import { toModel, type Model } from '@/game/shelf';
import { SCENARIOS } from '@/game/workshop';

const house: Model = [
  { x: 0, y: 0, z: 0, w: 4, d: 2, color: 'red' },
  { x: 0, y: 0, z: 3, w: 2, d: 2, color: 'clearBlue', kind: 'window' },
  { x: 2, y: 0, z: 3, w: 2, d: 2, color: 'white', kind: 'slope', face: 3 },
  { x: 2, y: 0, z: 6, w: 1, d: 1, color: 'grey', kind: 'tile' },
];
const mission: Draft = { base: 'islands', friend: 'monkey', from: { x: 10, y: 6 }, home: { x: 1, y: 8 }, stars: [{ x: 5, y: 5 }, { x: 0, y: 0 }], limit: 3 };

describe('share codes', () => {
  it('a build comes back exactly, piece for piece and in the same order', () => {
    const code = buildCode(house)!;
    expect(code).toMatch(/^B[2-9A-Z-]+$/);
    expect(readBuild(code)).toEqual(house);
    expect(readBuild(code.toLowerCase().replace(/-/g, ' '))).toEqual(house);
  });

  it('every model of the workshop round-trips', () => {
    for (const s of SCENARIOS.filter((x) => x.goal)) {
      const model = toModel(s.goal!);
      expect(readBuild(buildCode(model)!)).toEqual(model);
    }
  });

  it('the biggest build a shelf holds still fits in a code', () => {
    const big: Model = Array.from({ length: 80 }, (_, i) => ({ x: (i % 8) * 4, y: Math.floor(i / 8) * 4, z: 0, w: 4, d: 4, color: CODE_COLORS[i % CODE_COLORS.length], kind: 'plate' as const }));
    const code = buildCode(big)!;
    expect(readBuild(code)).toEqual(big);
    expect(buildCode([...big, big[0]])).toBeNull();
    expect(buildCode([])).toBeNull();
  });

  it('a mistyped code is refused, never half-read', () => {
    const code = tidy(buildCode(house)!);
    for (let i = 0; i < code.length; i++) {
      const other = code[i] === 'A' ? 'B' : 'A';
      expect(readBuild(code.slice(0, i) + other + code.slice(i + 1))).toBeNull();
    }
    // Two neighbours swapped.
    for (let i = 1; i + 1 < code.length; i++) {
      if (code[i] === code[i + 1]) continue;
      expect(readBuild(code.slice(0, i) + code[i + 1] + code[i] + code.slice(i + 2))).toBeNull();
    }
    expect(readBuild('')).toBeNull();
    expect(readBuild('hello')).toBeNull();
    expect(readBuild(missionCode(mission)!)).toBeNull();
  });

  it('a code for pieces that share one space is refused', () => {
    const code = buildCode([house[0], { ...house[0], color: 'blue' }])!;
    expect(readBuild(code)).toBeNull();
  });

  it('a mission comes back exactly', () => {
    const code = missionCode(mission)!;
    expect(code).toMatch(/^M/);
    expect(readMission(code)).toEqual(mission);
    expect(readMission(buildCode(house)!)).toBeNull();
    expect(missionCode(emptyDraft())).toBeNull();
    const simple: Draft = { ...emptyDraft(), from: { x: 10, y: 6 }, home: { x: 1, y: 6 } };
    expect(readMission(missionCode(simple)!)).toEqual(simple);
  });

  it('every colour and kind of piece has its place in a code', () => {
    expect([...CODE_COLORS].sort()).toEqual(Object.keys(brick).sort());
    expect([...CODE_KINDS].sort()).toEqual([...KINDS].sort());
  });

  it('typing O for Q or I for L still works', () => {
    expect(tidy('ab-cd 0o1i')).toBe('ABCDQQLL');
  });

  it('the grown-ups gate asks a times sum', () => {
    for (let n = 0; n < 40; n++) {
      const q = gateQuestion(n);
      expect(q.answer).toBe(q.a * q.b);
      expect(q.answer).toBeGreaterThanOrEqual(24);
    }
    expect(gateQuestion(1)).not.toEqual(gateQuestion(2));
  });
});
