import * as S from '@/domain/session';

const make = () => S.createSession({ id: 's1', groupId: 'g1', challengeId: 'tower', learnerIds: ['a', 'b', 'c'], now: '2026-12-08T00:00:00Z' });

describe('Session', () => {
  it('starts at check-in with one round per learner and roles assigned', () => {
    const s = make();
    expect(s.phase).toBe('checkin');
    expect(s.totalRounds).toBe(3);
    expect(Object.values(S.currentRoles(s)).sort()).toEqual(['builder', 'engineer', 'supplier']);
  });

  it('walks the six phases in the book order and stops at the end', () => {
    let s = make();
    const seen = [s.phase];
    for (let i = 0; i < 8; i++) {
      s = S.nextPhase(s);
      if (seen[seen.length - 1] !== s.phase) seen.push(s.phase);
    }
    expect(seen).toEqual(['checkin', 'plan', 'build', 'freestyle', 'cleanup', 'farewell']);
    expect(S.previousPhase(make()).phase).toBe('checkin');
  });

  it('switches roles at equal step blocks: a 90-step build swaps at steps 30 and 60', () => {
    expect(S.switchPoints(90, 3)).toEqual([30, 60]);
    expect(S.roundForStep(29, 90, 3)).toBe(0);
    expect(S.roundForStep(30, 90, 3)).toBe(1);
    expect(S.roundForStep(60, 90, 3)).toBe(2);
    expect(S.roundForStep(89, 90, 3)).toBe(2);
  });

  it('rotates roles when a step crosses into the next block, and back again', () => {
    let s = make();
    const first = S.currentRoles(s);
    s = S.goToStep(s, 3, 9);
    expect(s.round).toBe(1);
    expect(S.currentRoles(s)).not.toEqual(first);
    s = S.goToStep(s, 2, 9);
    expect(s.round).toBe(0);
    expect(S.currentRoles(s)).toEqual(first);
  });

  it('every learner holds every role by the last step', () => {
    let s = make();
    for (let step = 0; step < 9; step++) s = S.goToStep(s, step, 9);
    for (const id of s.learnerIds) {
      const roles = new Set(s.assignments.filter((a) => a.learnerId === id).map((a) => a.role));
      expect(roles.size).toBe(3);
    }
  });

  it('records locks and never moves steps out of range', () => {
    let s = S.setLock(make(), 'a', 'builder');
    expect(S.currentRoles(s).a).toBe('builder');
    expect(s.assignments.find((x) => x.learnerId === 'a')?.locked).toBe(true);
    s = S.setLock(s, 'a', null);
    expect(s.locks.a).toBeUndefined();
    expect(S.goToStep(s, 99, 5).step).toBe(4);
    expect(S.goToStep(s, -3, 5).step).toBe(0);
  });
});
