/** The parts catalogue: every kind of piece the child can pick, and the sizes it comes in ([short side, long side]). */
import type { PieceKind } from '@/domain/challenges';

export const KINDS: PieceKind[] = ['brick', 'plate', 'tile', 'slope', 'round', 'arch', 'panel', 'window', 'door', 'fence', 'wheel'];

export const KIND_SIZES: Record<PieceKind, [number, number][]> = {
  brick: [
    [1, 1],
    [1, 2],
    [1, 3],
    [1, 4],
    [2, 2],
    [2, 3],
    [2, 4],
    [2, 6],
  ],
  plate: [
    [1, 1],
    [1, 2],
    [1, 4],
    [2, 2],
    [2, 4],
    [2, 6],
    [4, 4],
    [6, 6],
    [8, 8],
  ],
  tile: [
    [1, 1],
    [1, 2],
    [1, 4],
    [2, 2],
    [2, 4],
  ],
  slope: [
    [1, 1],
    [1, 2],
    [2, 2],
    [2, 4],
  ],
  round: [
    [1, 1],
    [2, 2],
  ],
  arch: [
    [1, 3],
    [1, 4],
    [1, 6],
  ],
  panel: [
    [1, 2],
    [1, 4],
  ],
  window: [
    [1, 2],
    [1, 4],
  ],
  door: [[1, 3]],
  fence: [
    [1, 2],
    [1, 4],
  ],
  wheel: [[1, 2]],
};
