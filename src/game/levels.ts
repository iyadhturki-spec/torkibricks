/**
 * Islands and their levels. This file is the whole content of the game: a new island or a
 * new level is a new entry here, with no screen code to write.
 */
import { CHALLENGES, type Brick } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

import type { GameKind, IslandDef, LevelDef, Tier } from './types';

type Row = [x: number, y: number, z: number, w: number, d: number, color: BrickColor];
const build = (id: string, rows: Row[]): Brick[] =>
  rows.map(([x, y, z, w, d, color], i) => ({ id: `${id}-big-${i + 1}`, x, y, z, w, d, color }));

type Step = [kind: GameKind, tier: Tier, model?: string];
const path = (island: string, steps: Step[]): LevelDef[] =>
  steps.map(([kind, tier, model], i) => ({ id: `${island}-${i + 1}`, island, n: i + 1, kind, tier, model }));

export const ISLANDS: IslandDef[] = [
  {
    id: 'space',
    tone: 'grape',
    build: build('space', [
      [1, 1, 0, 4, 2, 'black'],
      [0, 1, 0, 1, 2, 'red'],
      [5, 1, 0, 1, 2, 'red'],
      [1, 1, 1, 4, 2, 'white'],
      [1, 1, 2, 4, 2, 'white'],
      [1, 1, 3, 4, 2, 'blue'],
      [1, 1, 4, 4, 2, 'white'],
      [1, 1, 5, 4, 2, 'red'],
      [2, 1, 6, 2, 2, 'white'],
      [2, 1, 7, 2, 2, 'red'],
      [2, 1, 8, 2, 1, 'red'],
      [2, 1, 9, 1, 1, 'yellow'],
    ]),
    levels: path('space', [
      ['copy', 1, 'tower'],
      ['odd', 1],
      ['count', 1],
      ['listen', 1],
      ['pattern', 1],
      ['flash', 1, 'stairs'],
      ['copy', 2, 'rocket'],
      ['odd', 2],
      ['count', 2],
      ['listen', 2],
      ['flash', 2, 'tree'],
      ['copy', 3, 'robot'],
    ]),
  },
  {
    id: 'ocean',
    tone: 'sky',
    build: build('ocean', [
      [1, 0, 0, 6, 2, 'blue'],
      [7, 0, 0, 1, 2, 'red'],
      [0, 0, 1, 4, 2, 'yellow'],
      [4, 0, 1, 4, 2, 'yellow'],
      [0, 0, 2, 2, 2, 'yellow'],
      [2, 0, 2, 2, 2, 'white'],
      [4, 0, 2, 2, 2, 'white'],
      [6, 0, 2, 2, 2, 'yellow'],
      [1, 0, 3, 6, 2, 'yellow'],
      [3, 0, 4, 2, 2, 'orange'],
      [3, 0, 5, 1, 1, 'black'],
      [3, 0, 6, 2, 1, 'black'],
    ]),
    levels: path('ocean', [
      ['copy', 1, 'boat'],
      ['pattern', 1],
      ['odd', 1],
      ['listen', 1],
      ['count', 1],
      ['flash', 1, 'tower'],
      ['copy', 2, 'bridge'],
      ['pattern', 2],
      ['odd', 3],
      ['count', 3],
      ['listen', 3],
      ['copy', 3, 'lighthouse'],
    ]),
  },
  { id: 'desert', tone: 'warn', build: [], levels: [], soon: true },
  { id: 'jungle', tone: 'go', build: [], levels: [], soon: true },
  { id: 'city', tone: 'stop', build: [], levels: [], soon: true },
];

export const LEVELS: LevelDef[] = ISLANDS.flatMap((i) => i.levels);

export const getIsland = (id: string) => ISLANDS.find((i) => i.id === id);
export const getLevel = (id: string) => LEVELS.find((l) => l.id === id);

/** The bricks of a model, in the order they are built. */
export function modelBricks(modelId: string): Brick[] {
  const c = CHALLENGES.find((x) => x.id === modelId);
  if (!c) return [];
  const byId = new Map(c.bricks.map((b) => [b.id, b]));
  return c.steps.flat().map((id) => byId.get(id)!);
}

/** The weekly challenge: a build against the clock, made to be filmed and shared. */
export const WEEKLY: LevelDef = { id: 'weekly-1', island: 'weekly', n: 0, kind: 'copy', tier: 2, model: 'camel' };

/** Movement cards shown after every third level: real hands, real bricks. */
export const HANDS_CARDS = ['otherHand', 'eyesClosed', 'tallTower', 'sortColors'] as const;
