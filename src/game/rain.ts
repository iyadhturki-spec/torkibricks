/**
 * Brick Rain: bricks fall into a wall eight studs wide. Slide and turn each one so every
 * layer is filled with no holes; a full layer locks with a click and counts as built.
 * Every piece is a plain straight brick, 1 to 4 studs long, lying down or standing up.
 * Pure rules, no drawing.
 */
import type { BrickColor } from '@/design/tokens';

import { rng } from './engine';

export const COLS = 8;
export const ROWS = 12;
const COLORS: BrickColor[] = ['red', 'blue', 'yellow', 'green', 'orange', 'purple'];

export interface Cell {
  color: BrickColor;
  /** Cells of the same brick share an id, so it can be drawn as one piece. */
  brick: number;
}

export interface Falling {
  x: number;
  /** Row of its lowest cells; 0 is the bottom layer. */
  y: number;
  w: number;
  h: number;
  color: BrickColor;
  id: number;
}

export interface Rain {
  /** grid[row][col], row 0 at the bottom. */
  grid: (Cell | null)[][];
  piece: Falling | null;
  next: { length: number; color: BrickColor };
  layers: number;
  /** The widths of the bricks in the last locked layer, e.g. [3, 4, 1], for "3 + 4 + 1 = 8". */
  lastSum: number[] | null;
  over: boolean;
  seed: number;
  count: number;
}

const emptyGrid = (): (Cell | null)[][] => Array.from({ length: ROWS }, () => Array<Cell | null>(COLS).fill(null));

function draw(seed: number, count: number): { length: number; color: BrickColor } {
  const r = rng(seed + count * 7919);
  // Short bricks are a little more common, so there is always something to fill a gap with.
  return { length: r.pick([1, 2, 2, 3, 3, 4, 4]), color: r.pick(COLORS) };
}

function fits(grid: (Cell | null)[][], p: Falling): boolean {
  if (p.x < 0 || p.x + p.w > COLS || p.y < 0) return false;
  for (let r = p.y; r < p.y + p.h; r++) {
    if (r >= ROWS) continue; // may poke above the top while entering
    for (let c = p.x; c < p.x + p.w; c++) if (grid[r][c]) return false;
  }
  return true;
}

function spawn(state: Rain): Rain {
  const { length, color } = state.next;
  const piece: Falling = { x: Math.floor((COLS - length) / 2), y: ROWS - 1, w: length, h: 1, color, id: state.count + 1 };
  const count = state.count + 1;
  const next = draw(state.seed, count);
  if (!fits(state.grid, piece)) return { ...state, piece: null, over: true, next, count };
  return { ...state, piece, next, count };
}

export function start(seed: number): Rain {
  return spawn({ grid: emptyGrid(), piece: null, next: draw(seed, 0), layers: 0, lastSum: null, over: false, seed, count: 0 });
}

export function slide(state: Rain, dx: number): Rain {
  if (!state.piece) return state;
  const moved = { ...state.piece, x: state.piece.x + dx };
  return fits(state.grid, moved) ? { ...state, piece: moved } : state;
}

/** Stand a lying brick up, or lay a standing one down, nudging sideways if a wall is in the way. */
export function turn(state: Rain): Rain {
  const p = state.piece;
  if (!p || p.w === p.h) return state;
  for (const shift of [0, -1, 1, -2, 2, -3]) {
    const turned = { ...p, w: p.h, h: p.w, x: p.x + shift };
    if (fits(state.grid, turned)) return { ...state, piece: turned };
  }
  return state;
}

function lock(state: Rain): Rain {
  const p = state.piece!;
  const grid = state.grid.map((row) => [...row]);
  for (let r = p.y; r < p.y + p.h; r++) {
    if (r >= ROWS) return { ...state, piece: null, over: true };
    for (let c = p.x; c < p.x + p.w; c++) grid[r][c] = { color: p.color, brick: p.id };
  }
  let layers = state.layers;
  let lastSum = state.lastSum;
  const kept: (Cell | null)[][] = [];
  for (const row of grid) {
    if (row.every(Boolean)) {
      layers++;
      const widths: number[] = [];
      row.forEach((cell, i) => {
        if (i > 0 && row[i - 1]!.brick === cell!.brick) widths[widths.length - 1]++;
        else widths.push(1);
      });
      lastSum = widths;
    } else kept.push(row);
  }
  while (kept.length < ROWS) kept.push(Array<Cell | null>(COLS).fill(null));
  return spawn({ ...state, grid: kept, piece: null, layers, lastSum });
}

/** One step down; the brick locks when it can go no further. */
export function fall(state: Rain): Rain {
  if (!state.piece || state.over) return state;
  const lower = { ...state.piece, y: state.piece.y - 1 };
  return fits(state.grid, lower) ? { ...state, piece: lower } : lock(state);
}

/** Straight down and lock. */
export function drop(state: Rain): Rain {
  let s = state;
  const id = state.piece?.id;
  while (s.piece && s.piece.id === id && !s.over) s = fall(s);
  return s;
}

/** Where the falling brick would land, for the landing shadow. */
export function landingRow(state: Rain): number | null {
  if (!state.piece) return null;
  let y = state.piece.y;
  while (fits(state.grid, { ...state.piece, y: y - 1 })) y--;
  return y;
}

/** Bricks fall faster as layers are built, but never frantic. */
export function stepMs(layers: number): number {
  return Math.max(320, 900 - Math.floor(layers / 3) * 70);
}
