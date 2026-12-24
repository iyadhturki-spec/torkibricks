/**
 * Brick Rain, "follow the picture": the falling bricks are exactly the bricks of a picture,
 * and each must be dropped into its place.
 *
 * Pictures are typed as rows of letters, top row first, eight letters wide. A letter is a
 * colour, a dot is empty, and letters of the same colour side by side form one brick (up to
 * four studs long). To add or change a picture, edit the rows: nothing else needs to change.
 */
import { canOpen } from './open';
import type { BrickColor } from '@/design/tokens';

import { rng, seedOf } from './engine';
import { COLS, ROWS } from './rain';

const LETTER: Record<string, BrickColor> = { R: 'red', B: 'blue', Y: 'yellow', G: 'green', O: 'orange', P: 'purple', W: 'white', K: 'black', N: 'brown' };

export type PictureTier = 1 | 2 | 3;

export interface Slot {
  x: number;
  y: number;
  w: number;
  color: BrickColor;
}

export interface Picture {
  id: string;
  tier: PictureTier;
  slots: Slot[];
  height: number;
}

export function pictureFromRows(id: string, tier: PictureTier, rows: string[]): Picture {
  const slots: Slot[] = [];
  rows
    .slice()
    .reverse()
    .forEach((row, y) => {
      if (row.length !== COLS) throw new Error(`Picture ${id}: every row must be ${COLS} letters wide`);
      let x = 0;
      while (x < COLS) {
        const letter = row[x];
        if (letter === '.') {
          x++;
          continue;
        }
        const color = LETTER[letter];
        if (!color) throw new Error(`Picture ${id}: unknown colour letter "${letter}"`);
        let w = 1;
        while (w < 4 && x + w < COLS && row[x + w] === letter) w++;
        slots.push({ x, y, w, color });
        x += w;
      }
    });
  return { id, tier, slots, height: rows.length };
}

export const PICTURES: Picture[] = [
  pictureFromRows('steps', 1, [
    '......GG',
    '....YYGG',
    '..RRYYGG',
    'BBRRYYGG',
  ]),
  pictureFromRows('house', 1, [
    '...RR...',
    '..RRRR..',
    '.RRRRRR.',
    '.YYBBYY.',
    '.YYBBYY.',
    '.YYYYYY.',
  ]),
  pictureFromRows('igloo', 1, [
    '..WWWW..',
    '.WWWWWW.',
    'WWWKKWWW',
    'WWWKKWWW',
  ]),
  pictureFromRows('duck', 1, [
    '..YY....',
    '..KYOO..',
    '..YYY...',
    'YYYYYYY.',
    '.YYYYY..',
    '..O..O..',
  ]),
  pictureFromRows('tree', 2, [
    '...GG...',
    '..GGGG..',
    '.GGRGGG.',
    '..GGGG..',
    '...NN...',
    '...NN...',
  ]),
  pictureFromRows('heart', 2, [
    '.RR..RR.',
    'RWRRRRRR',
    'RRRRRRRR',
    '.RRRRRR.',
    '..RRRR..',
    '...RR...',
  ]),
  pictureFromRows('boat', 2, [
    '....W...',
    '....WW..',
    '....WWW.',
    '....N...',
    'RRRRRRRR',
    '.RRRRRR.',
  ]),
  pictureFromRows('penguin', 2, [
    '..KKKK..',
    '.KWKKWK.',
    '.KKOOKK.',
    '.KWWWWK.',
    '.KWWWWK.',
    '.OO..OO.',
  ]),
  pictureFromRows('police', 2, [
    '...RB...',
    '..WBBW..',
    'BBWWWWBB',
    'BBBBBBBB',
    '.KK..KK.',
  ]),
  pictureFromRows('firetruck', 2, [
    '......B.',
    'YYYYYYR.',
    'RRRRRRBR',
    'RRRRRRRR',
    '.KK..KK.',
  ]),
  pictureFromRows('rocket', 3, [
    '...RR...',
    '..RRRR..',
    '..WWWW..',
    '..WBBW..',
    '..WWWW..',
    '..WBBW..',
    '..WWWW..',
    '.RRWWRR.',
    'RR.KK.RR',
  ]),
  pictureFromRows('castle', 3, [
    'R......R',
    'W.W..W.W',
    'WWWWWWWW',
    'WWBWWBWW',
    'WWWWWWWW',
    'WWWNNWWW',
    'WWWNNWWW',
  ]),
  pictureFromRows('monkey', 3, [
    '..NNNN..',
    '.NOOOON.',
    'NNKOOKNN',
    '.NOOOON.',
    '.NNNNNN.',
    'NN.NN.NN',
  ]),
  pictureFromRows('gorilla', 3, [
    '..KKKK..',
    '.KNNNNK.',
    '.KWNNWK.',
    'KKKNNKKK',
    'KKKKKKKK',
    'KK.KK.KK',
  ]),
];

export const getPicture = (id: string) => PICTURES.find((p) => p.id === id);

/** The child's own picture is kept under this id. */
export const MINE = 'mine';
export const MINE_KEY = 'picture.mine';
export const MINE_ROWS = 8;
export const LETTERS = Object.keys(LETTER);
export const colorOfLetter = (letter: string): BrickColor | undefined => LETTER[letter];

/** Empty rows above and below a drawing are cut away, so it always stands on the floor. */
export function trimRows(rows: string[]): string[] {
  const empty = (r: string) => /^\.*$/.test(r);
  let a = 0;
  let b = rows.length;
  while (a < b && empty(rows[a])) a++;
  while (b > a && empty(rows[b - 1])) b--;
  return rows.slice(a, b);
}

/** Bricks with nothing under them: a falling brick could never stop there. */
export function floating(pic: Picture): Slot[] {
  return pic.slots.filter(
    (s) => s.y > 0 && !pic.slots.some((u) => u.y === s.y - 1 && u.x < s.x + s.w && s.x < u.x + u.w),
  );
}

/** A picture opens when the ones before it are finished; one of them may be left for later. */
export function pictureOpen(stars: Record<string, number>, id: string): boolean {
  const i = PICTURES.findIndex((p) => p.id === id);
  return i <= 0 || canOpen(stars, PICTURES.map((p) => `pic-${p.id}`), i);
}

export const pictureStars = (mistakes: number) => (mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1);

export interface Falling {
  x: number;
  y: number;
  w: number;
  h: number;
  color: BrickColor;
}

export interface PictureGame {
  picture: Picture;
  /** Indexes of slots already filled. */
  placed: number[];
  /** Indexes of slots still to come, in order. */
  queue: number[];
  piece: Falling | null;
  mistakes: number;
  /** Counts wrong drops, so the screen can react to each one. */
  bounces: number;
  done: boolean;
}

function spawn(game: PictureGame): PictureGame {
  const next = game.queue[0];
  if (next === undefined) return { ...game, piece: null, done: true };
  const slot = game.picture.slots[next];
  // On the hardest pictures some bricks arrive standing up and must be turned.
  const standing = game.picture.tier === 3 && slot.w > 1 && rng(seedOf(game.picture.id) + next * 31 + game.bounces).next() < 0.4;
  const w = standing ? 1 : slot.w;
  const h = standing ? slot.w : 1;
  return { ...game, piece: { x: Math.floor((COLS - w) / 2), y: ROWS - h, w, h, color: slot.color } };
}

export function startPicture(pic: Picture): PictureGame {
  return spawn({ picture: pic, placed: [], queue: pic.slots.map((_, i) => i), piece: null, mistakes: 0, bounces: 0, done: false });
}

function fits(game: PictureGame, p: Falling): boolean {
  if (p.x < 0 || p.x + p.w > COLS || p.y < 0) return false;
  return !game.placed.some((i) => {
    const s = game.picture.slots[i];
    return s.y >= p.y && s.y < p.y + p.h && s.x < p.x + p.w && p.x < s.x + s.w;
  });
}

export function slidePiece(game: PictureGame, dx: number): PictureGame {
  if (!game.piece) return game;
  const moved = { ...game.piece, x: game.piece.x + dx };
  return fits(game, moved) ? { ...game, piece: moved } : game;
}

export function turnPiece(game: PictureGame): PictureGame {
  const p = game.piece;
  if (!p || p.w === p.h) return game;
  for (const shift of [0, -1, 1, -2, 2, -3]) {
    const turned = { ...p, w: p.h, h: p.w, x: p.x + shift };
    if (fits(game, turned)) return { ...game, piece: turned };
  }
  return game;
}

function land(game: PictureGame): PictureGame {
  const p = game.piece!;
  const hit = game.queue.find((i) => {
    const s = game.picture.slots[i];
    return p.h === 1 && s.x === p.x && s.y === p.y && s.w === p.w && s.color === p.color;
  });
  if (hit === undefined) {
    // Not its place: the brick goes back to the top. Nothing is lost.
    return spawn({ ...game, mistakes: game.mistakes + 1, bounces: game.bounces + 1 });
  }
  return spawn({ ...game, placed: [...game.placed, hit], queue: game.queue.filter((i) => i !== hit) });
}

export function fallPiece(game: PictureGame): PictureGame {
  if (!game.piece || game.done) return game;
  const lower = { ...game.piece, y: game.piece.y - 1 };
  return fits(game, lower) ? { ...game, piece: lower } : land(game);
}

export function dropPiece(game: PictureGame): PictureGame {
  let g = game;
  const before = game.placed.length + game.bounces;
  while (g.piece && !g.done && g.placed.length + g.bounces === before) g = fallPiece(g);
  return g;
}

export function landingY(game: PictureGame): number | null {
  if (!game.piece) return null;
  let y = game.piece.y;
  while (fits(game, { ...game.piece, y: y - 1 })) y--;
  return y;
}

/** Harder pictures fall faster. */
export const pictureStepMs = (tier: PictureTier) => ({ 1: 950, 2: 760, 3: 600 })[tier];
