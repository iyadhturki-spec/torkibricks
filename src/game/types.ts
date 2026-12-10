import type { Brick } from '@/domain/challenges';

/** What a game trains. Shown to grown-ups in plain words. */
export type Skill = 'spatial' | 'orientation' | 'discrimination' | 'memory' | 'maths' | 'language' | 'sequence' | 'motor';
export const SKILLS: Skill[] = ['spatial', 'orientation', 'discrimination', 'memory', 'sequence', 'motor', 'maths', 'language'];

export type GameKind =
  | 'copy'
  | 'flash'
  | 'odd'
  | 'count'
  | 'listen'
  | 'pattern'
  // School maths
  | 'takeaway'
  | 'times'
  | 'half'
  | 'measure'
  | 'shape'
  // Eyes and space
  | 'rotate'
  | 'mirror'
  | 'topview'
  | 'missing'
  | 'where'
  // Planning
  | 'order'
  // Memory and words
  | 'recall'
  | 'word';

export const SKILL_OF: Record<GameKind, Skill> = {
  copy: 'spatial',
  flash: 'memory',
  odd: 'discrimination',
  count: 'maths',
  listen: 'language',
  pattern: 'sequence',
  takeaway: 'maths',
  times: 'maths',
  half: 'maths',
  measure: 'maths',
  shape: 'maths',
  rotate: 'orientation',
  mirror: 'orientation',
  where: 'orientation',
  topview: 'spatial',
  missing: 'discrimination',
  order: 'sequence',
  recall: 'memory',
  word: 'language',
};

/** Difficulty step. 1 = guided, 2 = fewer hints, 3 = no hints. */
export type Tier = 1 | 2 | 3;

export interface LevelDef {
  id: string;
  island: string;
  /** Position on the island path, from 1. */
  n: number;
  kind: GameKind;
  tier: Tier;
  /** For copy and flash: the id of the model to build. */
  model?: string;
}

export interface IslandDef {
  id: string;
  tone: 'sky' | 'go' | 'warn' | 'grape' | 'stop' | 'ink';
  /** The big build that grows by one brick per level won. */
  build: Brick[];
  levels: LevelDef[];
  /** Islands without levels yet are shown as "coming soon". */
  soon?: boolean;
}

/** One stud seen from straight above. */
export interface TopCell {
  x: number;
  y: number;
  color: Brick['color'];
}

/** Something to draw: a few bricks, a big number, or a flat picture seen from above on a square grid. */
export type Visual = { type: 'bricks'; bricks: Brick[] } | { type: 'number'; value: number } | { type: 'top'; size: number; cells: TopCell[] };

/** One question of a choice game. Text is built in the UI from `say`, so it can be translated. */
export interface Round {
  say: { key: string; params?: Record<string, string | number> };
  /** Colour names in `params` that must be translated before use. */
  colorParams?: string[];
  show?: Visual;
  /** For memory rounds: `show` is hidden after this long, and only then do the choices appear. */
  hideMs?: number;
  options: Visual[];
  answer: number;
}
