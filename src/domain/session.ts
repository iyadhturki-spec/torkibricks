import { assignRoles, roundsNeeded } from './rotator';
import { PHASES, type Mood, type Phase, type Role, type Session } from './types';

export function createSession(params: {
  id: string;
  groupId: string;
  challengeId: string;
  learnerIds: string[];
  now: string;
}): Session {
  const { id, groupId, challengeId, learnerIds, now } = params;
  const base: Session = {
    id,
    groupId,
    challengeId,
    learnerIds,
    phase: 'checkin',
    round: 0,
    totalRounds: roundsNeeded(learnerIds),
    step: 0,
    locks: {},
    assignments: [],
    moods: {},
    startedAt: now,
  };
  return withAssignments(base);
}

function withAssignments(s: Session): Session {
  const current = assignRoles(s.learnerIds, s.round, s.locks);
  const others = s.assignments.filter((a) => a.round !== s.round);
  const assignments = [
    ...others,
    ...s.learnerIds.map((learnerId) => ({
      round: s.round,
      learnerId,
      role: current[learnerId],
      locked: Boolean(s.locks[learnerId]),
    })),
  ].sort((a, b) => a.round - b.round);
  return { ...s, assignments };
}

export function currentRoles(s: Session): Record<string, Role> {
  const out: Record<string, Role> = {};
  for (const a of s.assignments) if (a.round === s.round) out[a.learnerId] = a.role;
  return out;
}

export function phaseIndex(phase: Phase): number {
  return PHASES.indexOf(phase);
}

export function goToPhase(s: Session, phase: Phase): Session {
  return { ...s, phase };
}

export function nextPhase(s: Session): Session {
  const i = phaseIndex(s.phase);
  if (i >= PHASES.length - 1) return s;
  return { ...s, phase: PHASES[i + 1] };
}

export function previousPhase(s: Session): Session {
  const i = phaseIndex(s.phase);
  if (i <= 0) return s;
  return { ...s, phase: PHASES[i - 1] };
}

export function isLastRound(s: Session): boolean {
  return s.round >= s.totalRounds - 1;
}

/** Rotate to the next build round. After the last round the session moves to freestyle. */
export function nextRound(s: Session): Session {
  if (isLastRound(s)) return { ...s, phase: 'freestyle' };
  return withAssignments({ ...s, round: s.round + 1 });
}

export function setLock(s: Session, learnerId: string, role: Role | null): Session {
  const locks = { ...s.locks };
  if (role) {
    for (const [id, r] of Object.entries(locks)) if (r === role) delete locks[id];
    locks[learnerId] = role;
  } else {
    delete locks[learnerId];
  }
  const totalRounds = Math.max(s.round + 1, roundsNeeded(s.learnerIds, locks));
  return withAssignments({ ...s, locks, totalRounds });
}

export function setMood(s: Session, learnerId: string, mood: Mood): Session {
  return { ...s, moods: { ...s.moods, [learnerId]: mood } };
}

export function setStep(s: Session, step: number, stepCount: number): Session {
  return { ...s, step: Math.max(0, Math.min(stepCount - 1, step)) };
}

export function endSession(s: Session, now: string): Session {
  return { ...s, phase: 'farewell', endedAt: now };
}

/**
 * Book ch. 3: "for a set with 90 steps, the participants would switch roles at step 30 and
 * again at step 60". Returns the round a given step belongs to.
 */
export function roundForStep(step: number, stepCount: number, totalRounds: number): number {
  if (stepCount <= 0 || totalRounds <= 1) return 0;
  const block = stepCount / totalRounds;
  return Math.min(totalRounds - 1, Math.floor(step / block));
}

/** Steps at which roles switch (the first step of each new round). */
export function switchPoints(stepCount: number, totalRounds: number): number[] {
  const out: number[] = [];
  for (let r = 1; r < totalRounds; r++) out.push(Math.round((stepCount / totalRounds) * r));
  return out;
}

/** Move to a step; when it crosses a block boundary the roles rotate with it. */
export function goToStep(s: Session, step: number, stepCount: number): Session {
  const clamped = Math.max(0, Math.min(stepCount - 1, step));
  const round = roundForStep(clamped, stepCount, s.totalRounds);
  const moved = { ...s, step: clamped, round };
  return round === s.round ? moved : withAssignments(moved);
}
