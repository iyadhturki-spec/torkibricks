/**
 * Build with Torki: larger models that use every kind of piece, built step by step in 3D. All are
 * original. A model is a list of steps, a step is a list of pieces. Heights are in plates (a brick
 * is 3, a window or wall 6, a door 9). tests/bigbuilds.test.ts proves that every piece can go on in turn.
 */
import type { BrickColor } from '@/design/tokens';
import { CHALLENGES, type Brick, type PieceKind } from '@/domain/challenges';

type Row = [x: number, y: number, z: number, w: number, d: number, color: BrickColor, kind?: PieceKind, face?: 0 | 1 | 2 | 3];

export interface Guided {
  id: string;
  level: 1 | 2 | 3;
  /** Pieces in building order, step by step. */
  steps: Brick[][];
  /** One of the larger models (its own picture and name) or a small one from the real-bricks list. */
  big: boolean;
}

const big = (id: string, level: 1 | 2 | 3, steps: Row[][]): Guided => {
  let n = 0;
  return { id, level, big: true, steps: steps.map((s) => s.map(([x, y, z, w, d, color, kind, face]) => ({ id: `${id}-${++n}`, x, y, z, w, d, color, ...(kind ? { kind } : {}), ...(face !== undefined ? { face } : {}) }))) };
};

/** One round piece on another, from `z` up. */
const column = (x: number, y: number, z: number, wide: 1 | 2, colors: BrickColor[]): Row[] => colors.map((c, i) => [x, y, z + i * 3, wide, wide, c, 'round']);

export const BIG_BUILDS: Guided[] = [
  big('cake', 1, [
    [[3, 3, 0, 6, 6, 'white', 'plate']],
    [[4, 4, 1, 2, 4, 'pink'], [6, 4, 1, 2, 4, 'pink']],
    [[4, 4, 4, 4, 4, 'white', 'plate']],
    [[4, 4, 5, 4, 2, 'pink'], [4, 6, 5, 4, 2, 'pink']],
    [[4, 4, 8, 4, 4, 'white', 'plate']],
    [[5, 5, 9, 2, 2, 'red', 'round']],
    [[4, 4, 9, 1, 1, 'sky', 'round'], [7, 4, 9, 1, 1, 'yellow', 'round'], [4, 7, 9, 1, 1, 'yellow', 'round'], [7, 7, 9, 1, 1, 'sky', 'round']],
    [[4, 4, 12, 1, 1, 'clearYellow', 'plate'], [7, 4, 12, 1, 1, 'clearYellow', 'plate'], [4, 7, 12, 1, 1, 'clearYellow', 'plate'], [7, 7, 12, 1, 1, 'clearYellow', 'plate']],
  ]),
  big('dino', 1, [
    [[3, 5, 0, 1, 2, 'green'], [8, 5, 0, 1, 2, 'green']],
    [[3, 5, 3, 1, 2, 'green'], [8, 5, 3, 1, 2, 'green']],
    [[3, 5, 6, 6, 2, 'green']],
    [[1, 5, 9, 4, 2, 'green'], [5, 5, 9, 4, 2, 'lime']],
    [[1, 5, 12, 2, 2, 'green', 'slope', 2]],
    [[3, 5, 12, 4, 2, 'green'], [7, 5, 12, 2, 2, 'green']],
    [[3, 5, 15, 1, 2, 'orange', 'slope', 2], [4, 5, 15, 1, 2, 'yellow', 'slope', 2], [5, 5, 15, 1, 2, 'orange', 'slope', 2], [6, 5, 15, 1, 2, 'yellow', 'slope', 2]],
    [[7, 5, 15, 2, 2, 'green']],
    [[7, 5, 18, 2, 2, 'lime']],
    [[7, 5, 21, 3, 2, 'green']],
    [[8, 5, 24, 1, 1, 'white', 'round'], [8, 6, 24, 1, 1, 'white', 'round']],
  ]),
  big('oasis', 1, [
    [[2, 2, 0, 8, 8, 'sand', 'plate']],
    [[6, 7, 1, 4, 2, 'clearBlue', 'tile'], [6, 6, 1, 2, 1, 'clearBlue', 'tile']],
    [[2, 6, 1, 2, 4, 'red', 'slope', 2], [4, 6, 1, 2, 4, 'white', 'slope', 0]],
    column(4, 4, 1, 1, ['brown', 'brown', 'brown']),
    column(4, 4, 10, 1, ['brown', 'brown']),
    [[3, 4, 16, 4, 1, 'green', 'plate'], [4, 3, 17, 1, 4, 'lime', 'plate'], [4, 4, 18, 1, 1, 'green', 'round']],
    column(8, 3, 1, 1, ['brown', 'brown', 'brown']),
    [[6, 3, 10, 4, 1, 'green', 'plate'], [8, 2, 11, 1, 4, 'lime', 'plate'], [8, 3, 12, 1, 1, 'green', 'round']],
    [[9, 5, 1, 1, 1, 'clearOrange', 'round']],
  ]),
  big('house', 2, [
    [[2, 2, 0, 8, 8, 'green', 'plate']],
    [[3, 8, 1, 2, 1, 'white'], [5, 8, 1, 3, 1, 'brown', 'door'], [8, 8, 1, 1, 1, 'white']],
    [[3, 4, 1, 1, 4, 'white'], [8, 4, 1, 1, 4, 'white']],
    [[3, 3, 1, 4, 1, 'white', 'panel'], [7, 3, 1, 2, 1, 'white', 'panel']],
    [[3, 8, 4, 2, 1, 'blue', 'window'], [8, 8, 4, 1, 1, 'white'], [8, 8, 7, 1, 1, 'white']],
    [[3, 4, 4, 1, 4, 'blue', 'window'], [8, 4, 4, 1, 4, 'blue', 'window']],
    [[3, 3, 7, 2, 1, 'white'], [5, 3, 7, 4, 1, 'white']],
    [[3, 5, 10, 6, 2, 'red']],
    [[3, 7, 10, 4, 2, 'red', 'slope', 1], [7, 7, 10, 2, 2, 'red', 'slope', 1]],
    [[3, 3, 10, 4, 2, 'red', 'slope', 3], [7, 3, 10, 2, 2, 'red', 'slope', 3]],
    [[3, 6, 13, 2, 1, 'orange', 'slope', 1], [5, 6, 13, 2, 1, 'orange', 'slope', 1], [7, 6, 13, 2, 1, 'orange', 'slope', 1]],
    [[3, 5, 13, 2, 1, 'orange', 'slope', 3], [5, 5, 13, 2, 1, 'orange', 'slope', 3], [7, 5, 13, 2, 1, 'orange', 'slope', 3]],
    [[5, 9, 1, 2, 1, 'sand', 'tile'], [7, 9, 1, 1, 1, 'sand', 'tile']],
    [[9, 9, 1, 1, 1, 'green', 'round'], [2, 9, 1, 1, 1, 'green', 'round']],
    [[9, 9, 4, 1, 1, 'pink', 'round'], [2, 9, 4, 1, 1, 'yellow', 'round']],
  ]),
  big('elephant', 2, [
    [[2, 4, 0, 2, 1, 'grey'], [2, 7, 0, 2, 1, 'grey'], [6, 4, 0, 2, 1, 'grey'], [6, 7, 0, 2, 1, 'grey']],
    [[2, 4, 3, 2, 1, 'grey'], [2, 7, 3, 2, 1, 'grey'], [6, 4, 3, 2, 1, 'grey'], [6, 7, 3, 2, 1, 'grey']],
    [[2, 4, 6, 6, 2, 'grey'], [2, 6, 6, 6, 2, 'grey']],
    [[2, 4, 9, 2, 4, 'grey'], [4, 4, 9, 4, 2, 'grey'], [4, 6, 9, 4, 2, 'grey']],
    [[2, 4, 12, 4, 4, 'red', 'plate'], [3, 5, 13, 2, 2, 'yellow', 'tile']],
    [[9, 5, 0, 1, 2, 'grey'], [9, 5, 3, 1, 2, 'grey'], [9, 5, 6, 1, 2, 'grey'], [9, 5, 9, 1, 2, 'grey']],
    [[6, 5, 12, 4, 2, 'grey']],
    [[7, 4, 15, 1, 4, 'pink'], [6, 5, 15, 1, 2, 'grey'], [8, 5, 15, 2, 2, 'grey']],
    [[7, 4, 18, 1, 4, 'pink'], [6, 5, 18, 1, 2, 'grey'], [8, 5, 18, 1, 2, 'grey']],
    [[9, 5, 18, 1, 1, 'black'], [9, 6, 18, 1, 1, 'black']],
    [[6, 5, 21, 4, 2, 'grey', 'plate']],
  ]),
  big('rocket', 2, [
    [[3, 3, 0, 6, 6, 'grey', 'plate']],
    [[5, 5, 1, 2, 2, 'clearOrange', 'round']],
    [[4, 5, 1, 1, 2, 'red'], [7, 5, 1, 1, 2, 'red'], [5, 4, 1, 2, 1, 'red'], [5, 7, 1, 2, 1, 'red']],
    [[3, 5, 1, 1, 2, 'orange', 'slope', 2], [8, 5, 1, 1, 2, 'orange', 'slope', 0], [5, 3, 1, 2, 1, 'orange', 'slope', 3], [5, 8, 1, 2, 1, 'orange', 'slope', 1]],
    [[4, 4, 4, 4, 4, 'red', 'plate']],
    [[4, 4, 5, 2, 4, 'white'], [6, 4, 5, 2, 4, 'white']],
    [[4, 4, 8, 4, 2, 'white'], [4, 6, 8, 4, 2, 'white']],
    [[5, 7, 11, 2, 1, 'blue', 'window'], [5, 4, 11, 2, 1, 'blue', 'window']],
    [[4, 4, 11, 1, 4, 'white'], [7, 4, 11, 1, 4, 'white']],
    [[4, 4, 14, 1, 4, 'white'], [7, 4, 14, 1, 4, 'white']],
    [[4, 4, 17, 4, 4, 'red', 'plate']],
    [[5, 5, 18, 2, 2, 'red', 'round']],
    [[4, 5, 18, 1, 2, 'red', 'slope', 2], [7, 5, 18, 1, 2, 'red', 'slope', 0], [5, 4, 18, 2, 1, 'red', 'slope', 3], [5, 7, 18, 2, 1, 'red', 'slope', 1]],
    [[5, 5, 21, 2, 2, 'white', 'round'], [5, 5, 24, 2, 2, 'red', 'round']],
  ]),
  big('lighthouse', 2, [
    [[3, 3, 0, 6, 6, 'grey', 'plate']],
    [[4, 4, 1, 2, 4, 'white'], [6, 4, 1, 2, 4, 'white']],
    [[4, 4, 4, 4, 2, 'red'], [4, 6, 4, 4, 2, 'red']],
    [[4, 4, 7, 4, 4, 'white', 'plate']],
    column(5, 5, 8, 2, ['white', 'red']),
    column(5, 5, 14, 2, ['white', 'red']),
    [[4, 4, 20, 4, 4, 'black', 'plate']],
    [[4, 7, 21, 4, 1, 'white', 'fence'], [4, 4, 21, 4, 1, 'white', 'fence']],
    [[4, 5, 21, 1, 2, 'white', 'fence'], [7, 5, 21, 1, 2, 'white', 'fence']],
    column(5, 5, 21, 2, ['clearYellow', 'clearYellow']),
    [[5, 6, 27, 2, 1, 'red', 'slope', 1], [5, 5, 27, 2, 1, 'red', 'slope', 3]],
  ]),
  big('helicopter', 2, [
    [[3, 4, 0, 4, 1, 'black', 'plate'], [3, 7, 0, 4, 1, 'black', 'plate']],
    [[3, 4, 1, 1, 1, 'grey', 'round'], [6, 4, 1, 1, 1, 'grey', 'round'], [3, 7, 1, 1, 1, 'grey', 'round'], [6, 7, 1, 1, 1, 'grey', 'round']],
    [[3, 4, 4, 4, 4, 'yellow', 'plate']],
    [[4, 5, 5, 2, 2, 'red']],
    [[3, 4, 5, 1, 4, 'yellow', 'panel'], [6, 4, 5, 1, 4, 'yellow', 'window']],
    [[4, 7, 5, 2, 1, 'yellow', 'window'], [4, 4, 5, 2, 1, 'yellow', 'window']],
    [[3, 4, 11, 4, 4, 'yellow', 'plate']],
    [[0, 5, 12, 4, 2, 'yellow'], [0, 5, 15, 1, 2, 'red']],
    [[0, 5, 18, 1, 2, 'red', 'slope', 0]],
    [[5, 5, 12, 2, 2, 'grey', 'round']],
    [[3, 5, 15, 6, 2, 'black', 'plate']],
    [[5, 3, 16, 2, 6, 'black', 'plate'], [5, 5, 17, 2, 2, 'red', 'tile']],
  ]),
  big('ship', 2, [
    [[3, 5, 0, 6, 2, 'brown']],
    [[2, 4, 3, 4, 2, 'brown'], [6, 4, 3, 4, 2, 'brown'], [2, 6, 3, 4, 2, 'brown'], [6, 6, 3, 4, 2, 'brown']],
    [[3, 5, 6, 6, 2, 'sand', 'plate']],
    [[2, 4, 6, 4, 1, 'red'], [6, 4, 6, 4, 1, 'red'], [2, 7, 6, 4, 1, 'red'], [6, 7, 6, 4, 1, 'red']],
    [[2, 5, 6, 1, 2, 'red'], [9, 5, 6, 2, 2, 'red']],
    [[10, 5, 9, 1, 2, 'yellow', 'slope', 0], [2, 4, 9, 2, 4, 'brown']],
    [[2, 4, 12, 1, 4, 'yellow', 'fence']],
    column(6, 5, 7, 1, ['brown', 'brown', 'brown']),
    [[5, 5, 16, 4, 1, 'brown', 'plate'], [5, 5, 17, 4, 1, 'white', 'panel']],
    [[5, 5, 23, 4, 1, 'red', 'plate'], [6, 5, 24, 2, 1, 'white', 'panel']],
    [[6, 5, 30, 2, 1, 'red', 'plate'], [6, 5, 31, 1, 1, 'yellow', 'round']],
  ]),
  big('train', 3, [
    [[2, 5, 0, 4, 2, 'black']],
    [[0, 4, 0, 2, 1, 'grey', 'wheel'], [0, 7, 0, 2, 1, 'grey', 'wheel'], [3, 4, 0, 1, 1, 'black'], [3, 7, 0, 1, 1, 'black']],
    [[6, 4, 0, 2, 1, 'grey', 'wheel'], [6, 7, 0, 2, 1, 'grey', 'wheel'], [9, 4, 0, 2, 1, 'grey', 'wheel'], [9, 7, 0, 2, 1, 'grey', 'wheel']],
    [[0, 4, 3, 4, 2, 'blue', 'plate'], [0, 6, 3, 4, 2, 'blue', 'plate']],
    [[5, 4, 3, 6, 2, 'grey', 'plate'], [5, 6, 3, 6, 2, 'grey', 'plate']],
    [[0, 4, 4, 4, 1, 'blue'], [0, 7, 4, 4, 1, 'blue'], [0, 5, 4, 1, 2, 'blue'], [3, 5, 4, 1, 2, 'blue']],
    [[1, 5, 4, 1, 1, 'yellow', 'round'], [2, 5, 4, 1, 1, 'red', 'round'], [1, 6, 4, 1, 1, 'green', 'round'], [2, 6, 4, 1, 1, 'orange', 'round']],
    [[5, 4, 4, 2, 4, 'red'], [7, 5, 4, 4, 2, 'red']],
    [[7, 4, 4, 4, 1, 'black', 'tile'], [7, 7, 4, 4, 1, 'black', 'tile']],
    [[7, 5, 7, 4, 2, 'red']],
    [[5, 4, 7, 2, 1, 'red', 'window'], [5, 7, 7, 2, 1, 'red', 'window'], [5, 5, 7, 1, 2, 'red', 'window']],
    [[5, 4, 13, 2, 4, 'black', 'plate']],
    [[7, 5, 10, 2, 2, 'yellow', 'round'], [9, 5, 10, 2, 2, 'black', 'round']],
    [[9, 5, 13, 2, 2, 'black', 'round'], [9, 5, 16, 2, 2, 'yellow', 'plate']],
  ]),
  big('fireengine', 3, [
    [[2, 3, 0, 2, 1, 'grey', 'wheel'], [2, 6, 0, 2, 1, 'grey', 'wheel'], [7, 3, 0, 2, 1, 'grey', 'wheel'], [7, 6, 0, 2, 1, 'grey', 'wheel']],
    [[1, 3, 3, 6, 2, 'grey', 'plate'], [7, 3, 3, 4, 2, 'grey', 'plate'], [1, 5, 3, 4, 2, 'grey', 'plate'], [5, 5, 3, 6, 2, 'grey', 'plate']],
    [[1, 3, 4, 4, 2, 'red'], [1, 5, 4, 4, 2, 'red'], [5, 3, 4, 2, 4, 'red']],
    [[7, 3, 4, 2, 4, 'red'], [9, 3, 4, 2, 4, 'red']],
    [[1, 3, 7, 6, 2, 'white'], [1, 5, 7, 6, 2, 'white']],
    [[10, 3, 7, 1, 4, 'grey', 'plate'], [10, 3, 8, 1, 1, 'clearYellow', 'round'], [10, 6, 8, 1, 1, 'clearYellow', 'round']],
    [[7, 3, 7, 1, 4, 'red', 'panel'], [9, 3, 7, 1, 4, 'red', 'window']],
    [[8, 3, 7, 1, 1, 'red'], [8, 6, 7, 1, 1, 'red'], [8, 3, 10, 1, 1, 'clearBlue'], [8, 6, 10, 1, 1, 'clearBlue']],
    [[7, 3, 13, 2, 4, 'red', 'plate'], [9, 3, 13, 1, 4, 'red', 'plate']],
    [[8, 3, 14, 1, 1, 'clearBlue', 'round'], [8, 6, 14, 1, 1, 'clearBlue', 'round']],
    [[1, 4, 10, 2, 2, 'grey'], [5, 4, 10, 2, 2, 'grey']],
    [[1, 4, 13, 6, 2, 'yellow', 'plate']],
    [[1, 4, 14, 4, 1, 'yellow', 'fence'], [1, 5, 14, 4, 1, 'yellow', 'fence']],
    [[5, 4, 14, 2, 1, 'yellow', 'fence'], [5, 5, 14, 2, 1, 'yellow', 'fence']],
  ]),
  big('windhouse', 3, [
    [[2, 2, 0, 8, 8, 'sand', 'plate']],
    [[3, 8, 1, 3, 1, 'peach'], [6, 8, 1, 3, 1, 'teal', 'door']],
    [[3, 4, 1, 1, 4, 'peach'], [8, 4, 1, 1, 4, 'peach']],
    [[3, 3, 1, 4, 1, 'peach'], [7, 3, 1, 2, 1, 'peach']],
    [[3, 8, 4, 2, 1, 'teal', 'window'], [5, 8, 4, 1, 1, 'peach'], [5, 8, 7, 1, 1, 'peach']],
    [[3, 4, 4, 1, 4, 'peach'], [8, 4, 4, 1, 4, 'teal', 'window']],
    [[3, 3, 4, 2, 1, 'peach'], [5, 3, 4, 4, 1, 'peach']],
    [[3, 4, 7, 1, 4, 'peach'], [3, 3, 7, 4, 1, 'peach'], [7, 3, 7, 2, 1, 'peach']],
    [[3, 3, 10, 6, 2, 'sand', 'plate'], [3, 5, 10, 6, 2, 'sand', 'plate'], [3, 7, 10, 6, 2, 'sand', 'plate']],
    [[3, 8, 11, 1, 1, 'peach'], [5, 8, 11, 1, 1, 'peach'], [8, 8, 11, 1, 1, 'peach'], [8, 6, 11, 1, 1, 'peach']],
    [[3, 3, 11, 2, 4, 'peach'], [5, 3, 11, 2, 4, 'peach']],
    [[3, 6, 14, 4, 1, 'peach', 'arch'], [3, 3, 14, 4, 1, 'peach', 'arch']],
    [[3, 4, 14, 1, 2, 'brown', 'window'], [6, 4, 14, 1, 2, 'brown', 'window']],
    [[3, 6, 17, 4, 1, 'peach', 'arch'], [3, 3, 17, 4, 1, 'peach', 'arch']],
    [[3, 3, 20, 4, 4, 'sand', 'plate']],
    [[3, 3, 21, 1, 1, 'peach'], [6, 3, 21, 1, 1, 'peach'], [3, 6, 21, 1, 1, 'peach'], [6, 6, 21, 1, 1, 'peach']],
    [[9, 9, 1, 1, 1, 'green', 'round'], [2, 9, 1, 1, 1, 'green', 'round']],
  ]),
  big('castle', 3, [
    [[1, 1, 0, 2, 2, 'grey', 'round'], [9, 1, 0, 2, 2, 'grey', 'round'], [1, 9, 0, 2, 2, 'grey', 'round'], [9, 9, 0, 2, 2, 'grey', 'round']],
    [[1, 1, 3, 2, 2, 'grey', 'round'], [9, 1, 3, 2, 2, 'grey', 'round'], [1, 9, 3, 2, 2, 'grey', 'round'], [9, 9, 3, 2, 2, 'grey', 'round']],
    [[3, 1, 0, 4, 1, 'white'], [7, 1, 0, 2, 1, 'white'], [3, 1, 3, 2, 1, 'white'], [5, 1, 3, 4, 1, 'white']],
    [[1, 3, 0, 1, 4, 'white'], [1, 7, 0, 1, 2, 'white'], [1, 3, 3, 1, 2, 'white'], [1, 5, 3, 1, 4, 'white']],
    [[10, 3, 0, 1, 4, 'white'], [10, 7, 0, 1, 2, 'white'], [10, 3, 3, 1, 2, 'white'], [10, 5, 3, 1, 4, 'white']],
    [[3, 10, 0, 2, 1, 'white'], [5, 10, 0, 3, 1, 'red', 'door'], [8, 10, 0, 1, 1, 'white']],
    [[3, 10, 3, 2, 1, 'white'], [8, 10, 3, 1, 1, 'white'], [3, 10, 6, 2, 1, 'white'], [8, 10, 6, 1, 1, 'white']],
    [[4, 4, 0, 2, 4, 'lavender'], [6, 4, 0, 2, 4, 'lavender']],
    [[4, 4, 3, 4, 2, 'lavender'], [4, 6, 3, 4, 2, 'lavender']],
    [[4, 7, 6, 4, 1, 'purple', 'window'], [4, 4, 6, 4, 1, 'lavender', 'panel']],
    [[4, 5, 6, 1, 2, 'lavender', 'panel'], [7, 5, 6, 1, 2, 'purple', 'window']],
    [[4, 6, 12, 4, 2, 'purple', 'slope', 1], [4, 4, 12, 4, 2, 'purple', 'slope', 3]],
    [[3, 10, 9, 4, 1, 'white'], [7, 10, 9, 2, 1, 'white']],
    [[3, 10, 12, 1, 1, 'white'], [5, 10, 12, 1, 1, 'white'], [8, 10, 12, 1, 1, 'white']],
    [[3, 1, 6, 1, 1, 'white'], [5, 1, 6, 1, 1, 'white'], [8, 1, 6, 1, 1, 'white']],
    [[1, 3, 6, 1, 1, 'white'], [1, 5, 6, 1, 1, 'white'], [1, 8, 6, 1, 1, 'white']],
    [[10, 3, 6, 1, 1, 'white'], [10, 5, 6, 1, 1, 'white'], [10, 8, 6, 1, 1, 'white']],
    [[1, 1, 6, 2, 2, 'grey', 'round'], [9, 1, 6, 2, 2, 'grey', 'round'], [1, 9, 6, 2, 2, 'grey', 'round'], [9, 9, 6, 2, 2, 'grey', 'round']],
    [[1, 1, 9, 2, 2, 'grey', 'round'], [9, 1, 9, 2, 2, 'grey', 'round'], [1, 9, 9, 2, 2, 'grey', 'round'], [9, 9, 9, 2, 2, 'grey', 'round']],
    [[1, 1, 12, 2, 1, 'purple', 'slope', 3], [1, 2, 12, 2, 1, 'purple', 'slope', 1], [9, 1, 12, 2, 1, 'purple', 'slope', 3], [9, 2, 12, 2, 1, 'purple', 'slope', 1]],
    [[1, 9, 12, 2, 1, 'purple', 'slope', 3], [1, 10, 12, 2, 1, 'purple', 'slope', 1], [9, 9, 12, 2, 1, 'purple', 'slope', 3], [9, 10, 12, 2, 1, 'purple', 'slope', 1]],
  ]),
];

/** The smaller models of the real-bricks list, moved to the middle of the table. */
export const SMALL_BUILDS: Guided[] = CHALLENGES.map((c) => {
  const w = Math.max(...c.bricks.map((b) => b.x + b.w));
  const d = Math.max(...c.bricks.map((b) => b.y + b.d));
  const dx = Math.floor((12 - w) / 2);
  const dy = Math.floor((12 - d) / 2);
  const at = new Map(c.bricks.map((b) => [b.id, { ...b, x: b.x + dx, y: b.y + dy }]));
  return { id: `s-${c.id}`, level: c.level, big: false, steps: c.steps.map((s) => s.map((id) => at.get(id)!)) };
});

export const GUIDED: Guided[] = [...BIG_BUILDS, ...SMALL_BUILDS];
export const getGuided = (id: string) => GUIDED.find((g) => g.id === id);
export const piecesIn = (g: Guided): Brick[] => g.steps.flat();
/** Where a finished model is remembered among the stars. */
export const starOf = (g: Guided) => `build-${g.id}`;
