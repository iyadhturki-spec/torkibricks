import type { Domain, Observation, PromptLevel } from './types';

/**
 * Observation codes, grouped by target domain. Derived from the behavioural targets table
 * in the spec, checked against the book's Appendix B and C.
 */
export interface ObservationCode {
  code: string;
  domain: Domain;
}

export const OBSERVATION_CODES: ObservationCode[] = [
  { code: 'describedPiece', domain: 'communication' },
  { code: 'askedClarifying', domain: 'communication' },
  { code: 'jointAttention', domain: 'communication' },
  { code: 'waitedTurn', domain: 'collaboration' },
  { code: 'offeredHelp', domain: 'collaboration' },
  { code: 'solvedProblemTogether', domain: 'collaboration' },
  { code: 'stayedCalmAfterMistake', domain: 'regulation' },
  { code: 'acceptedRoleChange', domain: 'regulation' },
  { code: 'placedFromDirection', domain: 'visuospatial' },
  { code: 'followedSteps', domain: 'executive' },
];

export const DOMAINS: Domain[] = [
  'communication',
  'collaboration',
  'regulation',
  'visuospatial',
  'executive',
];

const PROMPT_WEIGHT: Record<PromptLevel, number> = {
  independent: 3,
  peer: 2,
  adultPoint: 1,
  handOverHand: 0,
};

export interface DomainSummary {
  domain: Domain;
  count: number;
  /** Share of observations made with no prompt, 0..1. Null when nothing was logged. */
  independence: number | null;
}

/** Summarise observations per domain. Independence weights prompt levels (independent = best). */
export function summarise(observations: Observation[]): DomainSummary[] {
  return DOMAINS.map((domain) => {
    const items = observations.filter((o) => o.domain === domain);
    if (items.length === 0) return { domain, count: 0, independence: null };
    const score = items.reduce((sum, o) => sum + PROMPT_WEIGHT[o.prompt], 0);
    return { domain, count: items.length, independence: score / (items.length * 3) };
  });
}

/** Trends are only shown after this many sessions, to avoid over-reading one session. */
export const MIN_SESSIONS_FOR_TREND = 3;

export function sessionsWithData(observations: Observation[]): number {
  return new Set(observations.map((o) => o.sessionId)).size;
}

/**
 * End-of-session evaluation items, from the book's Appendix C ("During the session did the
 * child..."). `positive: false` marks behaviours where "often" is a concern.
 */
export const EVALUATION_ITEMS: { key: string; positive: boolean }[] = [
  { key: 'builtWithOthers', positive: true },
  { key: 'followedRules', positive: true },
  { key: 'compromised', positive: true },
  { key: 'reconciled', positive: true },
  { key: 'helpedOthers', positive: true },
  { key: 'tookTurns', positive: true },
  { key: 'startedConversations', positive: true },
  { key: 'respondedPositively', positive: true },
  { key: 'negativeBehaviour', positive: false },
  { key: 'avoidedOthers', positive: false },
];
