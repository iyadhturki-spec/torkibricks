/**
 * Islands and their levels. This file is the whole content of the game: a new island or a
 * new level is a new entry here, with no screen code to write.
 */
import { BRICK, CHALLENGES, type Brick } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

import { CHOICE_KINDS } from './engine';
import type { GameKind, IslandDef, LevelDef, Tier } from './types';

type Row = [x: number, y: number, z: number, w: number, d: number, color: BrickColor];
const build = (id: string, rows: Row[]): Brick[] =>
  rows.map(([x, y, z, w, d, color], i) => ({ id: `${id}-big-${i + 1}`, x, y, z: z * BRICK, w, d, color }));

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
  {
    // School maths: taking away, rows and times, halves, measuring.
    id: 'desert',
    tone: 'warn',
    build: build('desert', [
      [0, 0, 0, 4, 2, 'yellow'],
      [4, 0, 0, 4, 2, 'yellow'],
      [1, 0, 1, 3, 2, 'orange'],
      [4, 0, 1, 3, 2, 'orange'],
      [2, 0, 2, 2, 2, 'yellow'],
      [4, 0, 2, 2, 2, 'yellow'],
      [3, 0, 3, 2, 2, 'orange'],
      [3, 0, 4, 2, 1, 'yellow'],
      [10, 0, 0, 1, 2, 'brown'],
      [10, 0, 1, 1, 2, 'brown'],
      [9, 0, 2, 3, 2, 'green'],
      [10, 0, 3, 1, 2, 'green'],
    ]),
    levels: path('desert', [
      ['count', 1],
      ['takeaway', 1],
      ['measure', 1],
      ['copy', 1, 'pyramid'],
      ['times', 1],
      ['half', 1],
      ['takeaway', 2],
      ['flash', 1, 'cactus'],
      ['times', 2],
      ['measure', 2],
      ['half', 2],
      ['copy', 2, 'camel'],
    ]),
  },
  {
    // Eyes and space: left and right, turning, mirror pictures, the view from above.
    id: 'jungle',
    tone: 'go',
    build: build('jungle', [
      [2, 0, 0, 2, 2, 'brown'],
      [2, 0, 1, 2, 2, 'brown'],
      [2, 0, 2, 2, 2, 'brown'],
      [0, 0, 3, 6, 2, 'orange'],
      [1, 0, 4, 4, 2, 'yellow'],
      [0, 0, 4, 1, 2, 'green'],
      [5, 0, 4, 1, 2, 'purple'],
      [1, 0, 5, 4, 2, 'red'],
      [0, 0, 6, 6, 2, 'green'],
      [1, 0, 7, 4, 2, 'green'],
      [2, 0, 8, 2, 2, 'green'],
      [3, 0, 9, 1, 1, 'red'],
    ]),
    levels: path('jungle', [
      ['copy', 1, 'tree'],
      ['where', 1],
      ['missing', 1],
      ['rotate', 1],
      ['mirror', 1],
      ['flash', 2, 'stairs'],
      ['topview', 1],
      ['where', 2],
      ['missing', 2],
      ['rotate', 2],
      ['mirror', 2],
      ['copy', 2, 'penguin'],
    ]),
  },
  {
    // Planning and shapes, and the hardest step of the maths games.
    id: 'city',
    tone: 'stop',
    build: build('city', [
      [0, 0, 0, 6, 2, 'black'],
      [1, 0, 1, 4, 2, 'blue'],
      [1, 0, 2, 4, 2, 'white'],
      [1, 0, 3, 4, 2, 'blue'],
      [1, 0, 4, 4, 2, 'white'],
      [1, 0, 5, 4, 2, 'blue'],
      [2, 0, 6, 2, 2, 'white'],
      [2, 0, 7, 2, 2, 'blue'],
      [2, 0, 8, 1, 1, 'red'],
      [7, 0, 0, 2, 2, 'red'],
      [7, 0, 1, 2, 2, 'yellow'],
      [7, 0, 2, 2, 2, 'red'],
    ]),
    levels: path('city', [
      ['order', 1],
      ['shape', 1],
      ['copy', 2, 'firetruck'],
      ['order', 2],
      ['shape', 2],
      ['topview', 2],
      ['flash', 2, 'police'],
      ['order', 3],
      ['takeaway', 3],
      ['times', 3],
      ['where', 3],
      ['copy', 3, 'bridge'],
    ]),
  },
  {
    // Memory and words: look and remember, listen and find.
    id: 'snow',
    tone: 'ink',
    build: build('snow', [
      [0, 0, 0, 2, 2, 'white'],
      [2, 0, 0, 2, 2, 'black'],
      [4, 0, 0, 2, 2, 'white'],
      [0, 0, 1, 3, 2, 'white'],
      [3, 0, 1, 3, 2, 'white'],
      [1, 0, 2, 4, 2, 'white'],
      [2, 0, 3, 2, 2, 'white'],
      [2, 0, 4, 1, 1, 'red'],
      [8, 0, 0, 2, 2, 'black'],
      [8, 0, 1, 2, 2, 'white'],
      [8, 0, 2, 2, 2, 'black'],
      [8, 0, 3, 1, 1, 'orange'],
    ]),
    levels: path('snow', [
      ['recall', 1],
      ['word', 1],
      ['flash', 1, 'pyramid'],
      ['listen', 2],
      ['recall', 2],
      ['flash', 2, 'boat'],
      ['word', 2],
      ['listen', 3],
      ['recall', 3],
      ['flash', 2, 'penguin'],
      ['word', 3],
      ['flash', 3, 'rocket'],
    ]),
  },
];

export const LEVELS: LevelDef[] = ISLANDS.flatMap((i) => i.levels);

export const getIsland = (id: string) => ISLANDS.find((i) => i.id === id);
/** Practice games a grown-up starts from the skills page: any game at any step, e.g. `practice-half-3`. */
export function practiceLevel(id: string): LevelDef | undefined {
  const m = /^practice-([a-z]+)-([123])$/.exec(id);
  if (!m || !CHOICE_KINDS.includes(m[1] as GameKind)) return undefined;
  return { id, island: 'practice', n: 0, kind: m[1] as GameKind, tier: Number(m[2]) as Tier };
}

export const getLevel = (id: string) => LEVELS.find((l) => l.id === id) ?? practiceLevel(id);

/** The bricks of a model, in the order they are built. */
export function modelBricks(modelId: string): Brick[] {
  const c = CHALLENGES.find((x) => x.id === modelId);
  if (!c) return [];
  const byId = new Map(c.bricks.map((b) => [b.id, b]));
  return c.steps.flat().map((id) => byId.get(id)!);
}

/** The weekly challenge: a build against the clock, made to be filmed and shared. */
export const WEEKLY_MODELS = ['camel', 'police', 'penguin', 'firetruck', 'gorilla', 'bridge', 'ambulance', 'giraffe', 'igloo', 'rocket', 'boat', 'robot'];

/** Weeks since Monday 5 January 1970, in the device's own time, so the challenge changes on Monday morning. */
export function weekNumber(date: Date): number {
  const local = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor((local / 86400000 - 4) / 7);
}

/** This week's challenge. Each week has its own id, so each week has its own best time. */
export function weeklyLevel(date: Date): LevelDef {
  const week = weekNumber(date);
  return { id: `weekly-${week}`, island: 'weekly', n: 0, kind: 'copy', tier: 2, model: WEEKLY_MODELS[week % WEEKLY_MODELS.length] };
}

export const WEEKLY: LevelDef = weeklyLevel(new Date());

/** Movement cards shown after every third level: real hands, real bricks. */
export const HANDS_CARDS = ['otherHand', 'eyesClosed', 'tallTower', 'sortColors'] as const;
