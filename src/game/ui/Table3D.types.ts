import type { Brick } from '@/domain/challenges';

import type { Piece } from '../build3d';
import type { Builder3DProps } from './Builder3D.types';

/** Short messages shown under the table. */
export type TableNote = 'busy' | 'smooth' | 'stuck' | 'limit' | 'noRoom' | 'shelfFull' | 'tooBig' | 'kept';

/** Everything here but the functions must be plain data: in the phone app it is sent into a web view. */
export interface Table3DProps extends Pick<Builder3DProps, 'locked' | 'fixed' | 'water' | 'ground' | 'actors' | 'blocked' | 'walk' | 'onWalkDone' | 'scenery' | 'effect' | 'size' | 'night' | 'photo' | 'onTop'> {
  bricks: Brick[];
  /** The brick that was just put down: it falls into place once. */
  drop: string | null;
  /** The brick in the hand. */
  picked: string | null;
  mode: string;
  /** The next piece to add. */
  piece: Piece;
  /** Set while a touch marks a stud (paint, place) instead of building. */
  spot?: { drag?: boolean };
  /** The shelf model a touch puts down, in shelf mode. */
  stampModel?: Omit<Brick, 'id'>[];
  /** Guided building: the places the piece in the hand may go. A touch then calls `onGuide` with one of them, or -1. */
  guides?: Omit<Brick, 'id'>[];
  onGuide?: (index: number) => void;
  /** Change it to let the finished model turn around and hop. */
  party?: number;
  /** No more bricks may be added. */
  full: boolean;
  height: number;
  onCommit: (next: Brick[], pick: string | null, drop: string | null) => void;
  onPick: (id: string | null) => void;
  onNote: (note: TableNote, wrong?: boolean) => void;
  onSpot: (cell: { x: number; y: number }) => void;
  /** A picture of the table was saved. */
  onPhoto: () => void;
}
