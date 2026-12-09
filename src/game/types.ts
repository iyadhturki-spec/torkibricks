import type { Brick } from '@/domain/challenges';

/** What a game trains. Shown to grown-ups in plain words. */
export type Skill = 'spatial' | 'memory' | 'discrimination' | 'maths' | 'language' | 'sequence';
export const SKILLS: Skill[] = ['spatial', 'memory', 'discrimination', 'maths', 'language', 'sequence'];

export type GameKind = 'copy' | 'flash' | 'odd' | 'count' | 'listen' | 'pattern';

export const SKILL_OF: Record<GameKind, Skill> = {
  copy: 'spatial',
  flash: 'memory',
  odd: 'discrimination',
  count: 'maths',
  listen: 'language',
  pattern: 'sequence',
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
  tone: 'sky' | 'go' | 'warn' | 'grape' | 'stop';
  /** The big build that grows by one brick per level won. */
  build: Brick[];
  levels: LevelDef[];
  /** Islands without levels yet are shown as "coming soon". */
  soon?: boolean;
}

/** Something to draw: a few bricks, or a big number. */
export type Visual = { type: 'bricks'; bricks: Brick[] } | { type: 'number'; value: number };

/** One question of a choice game. Text is built in the UI from `say`, so it can be translated. */
export interface Round {
  say: { key: string; params?: Record<string, string | number> };
  /** Colour names in `params` that must be translated before use. */
  colorParams?: string[];
  show?: Visual;
  options: Visual[];
  answer: number;
}
