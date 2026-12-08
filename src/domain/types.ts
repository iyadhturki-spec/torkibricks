/**
 * Core domain model. Mirrors the "Core entities" table in the Master App Specification.
 * Children are identified by nickname only; no full names, photos or national IDs.
 */

/** Roles from the book (ch. 3). 'leader' is the Project Leader used for groups of 4. */
export type Role = 'engineer' | 'supplier' | 'builder' | 'leader';

export const ROLES_FOR_GROUP: Record<3 | 4, Role[]> = {
  3: ['engineer', 'supplier', 'builder'],
  4: ['engineer', 'supplier', 'builder', 'leader'],
};

export type AgeBand = '6-8' | '9-11' | '12-14';

export type AvatarColor = 'blue' | 'yellow' | 'red' | 'green' | 'purple' | 'orange';

export type ConsentScope = 'sessions' | 'observations' | 'reports';

export interface Consent {
  guardianName: string;
  scopes: ConsentScope[];
  /** Version of the consent text the guardian agreed to. */
  version: string;
  givenAt: string;
  withdrawnAt?: string;
}

export interface SensoryProfile {
  sound: boolean;
  speech: boolean;
  reduceMotion: boolean;
  /** Number of tiles per row on the vocabulary board: fewer = simpler. */
  boardSize: 'small' | 'full';
  colorPatterns: boolean;
}

export const DEFAULT_SENSORY: SensoryProfile = {
  sound: false,
  speech: false,
  reduceMotion: true,
  boardSize: 'full',
  colorPatterns: true,
};

export interface Learner {
  id: string;
  nickname: string;
  avatar: AvatarColor;
  ageBand: AgeBand;
  sensory: SensoryProfile;
  consent: Consent | null;
  level: Level;
  createdAt: string;
}

/** Book ch. 3: switch at equal step blocks, or every few minutes. */
export type RotationRule = 'bySteps' | 'byTime';

export interface Group {
  id: string;
  name: string;
  learnerIds: string[];
  rotation: RotationRule;
  createdAt: string;
}

/** Session structure from the book (ch. 4). */
export type Phase = 'checkin' | 'plan' | 'build' | 'freestyle' | 'cleanup' | 'farewell';

export const PHASES: Phase[] = ['checkin', 'plan', 'build', 'freestyle', 'cleanup', 'farewell'];

export type Mood = 'calm' | 'okay' | 'wobbly';

export interface RoleAssignment {
  round: number;
  learnerId: string;
  role: Role;
  locked: boolean;
}

export type Domain = 'communication' | 'collaboration' | 'regulation' | 'visuospatial' | 'executive';

/**
 * Prompt levels follow the book's request ladder (ch. 3): the child manages alone, a peer
 * prompts, the adult points, and only last the adult guides hand-over-hand.
 */
export type PromptLevel = 'independent' | 'peer' | 'adultPoint' | 'handOverHand';

export const PROMPT_LEVELS: PromptLevel[] = ['independent', 'peer', 'adultPoint', 'handOverHand'];

/** The five club levels (ch. 6). Awarded by a peer vote, never automatically. */
export type Level = 'helper' | 'builder' | 'creator' | 'master' | 'genius';

export const LEVELS: Level[] = ['helper', 'builder', 'creator', 'master', 'genius'];

/** Appendix C rating scale. */
export type Rating = 'rarely' | 'prompted' | 'often';

export const RATINGS: Rating[] = ['rarely', 'prompted', 'often'];

export interface Evaluation {
  sessionId: string;
  learnerId: string;
  /** Keyed by EVALUATION_ITEMS. */
  ratings: Record<string, Rating>;
  note?: string;
  at: string;
}

export interface Observation {
  id: string;
  sessionId: string;
  learnerId: string;
  /** Key into OBSERVATION_CODES. */
  code: string;
  domain: Domain;
  prompt: PromptLevel;
  round: number;
  at: string;
  note?: string;
}

export interface Session {
  id: string;
  groupId: string;
  challengeId: string;
  learnerIds: string[];
  phase: Phase;
  round: number;
  /** Total build rounds: one per learner so everyone holds every role. */
  totalRounds: number;
  step: number;
  /** Set once the last build step has been completed. */
  buildDone?: boolean;
  locks: Record<string, Role>;
  assignments: RoleAssignment[];
  moods: Record<string, Mood>;
  startedAt: string;
  endedAt?: string;
}

