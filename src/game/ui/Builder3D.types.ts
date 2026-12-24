import type { Brick, PieceKind } from '@/domain/challenges';
import type { IconName } from '@/design/components/Icon';
import type { BrickColor } from '@/design/tokens';

export interface Builder3DProps {
  colors: BrickColor[];
  /** [short side, long side] */
  sizes: [number, number][];
  /** The kinds of piece on offer. Left out: bricks only, in the `sizes` given. Other kinds come in their catalogue sizes. */
  kinds?: PieceKind[];
  /** Studs along each side of the table. Left out: the small table, 12. A bigger table can be travelled: slide, zoom, home, little map. */
  size?: number;
  /** Night: low blue light, and the see-through yellow pieces glow. */
  night?: boolean;
  /** Show a camera button that saves a picture of the table to the device, under this file name. */
  photo?: string;
  /** Painted ground to draw flat on the table. */
  ground?: { x: number; y: number; layer: number; color: BrickColor }[];
  /**
   * Other things a touch on the table can do, each shown as a button beside Add and Move.
   * While one is chosen, a touch calls `onSpot` with the stud and the chosen option instead of building.
   */
  extras?: {
    id: string;
    label: string;
    hint: string;
    /** The picture on its button. */
    icon?: IconName;
    /** A finger dragged over the table keeps calling `onSpot`. */
    drag?: boolean;
    options?: { id: string; label: string; swatch?: string }[];
    onSpot: (cell: { x: number; y: number }, option?: string) => void;
  }[];
  /** The child's shelf of own models: keep a copy of a build, and stamp a kept model where the table is touched. */
  /** Pieces never slide under what is on the table: they always rest on top of it. */
  onTop?: boolean;
  shelf?: { models: Omit<Brick, 'id'>[][]; /** The first ones in `models` belong to Torki: they can be used but not taken off. */ gifts?: number; room: number; onSave: (model: Omit<Brick, 'id'>[]) => void; onRemove: (index: number) => void };
  initial?: Brick[];
  onChange?: (bricks: Brick[]) => void;
  /** Lock the table, e.g. while a goal is being shown. */
  locked?: boolean;
  /** The goal is reached: only the table is shown, without tools. */
  finished?: boolean;
  /** Story scenes: land that cannot be moved, open water, and the characters. */
  fixed?: Brick[];
  water?: { x: number; y: number }[];
  /** Story scenes: the world whose scenery stands around the plate. */
  scenery?: 'journey' | 'rescue' | 'jungle' | 'pond' | 'ice';
  actors?: { id: string; tint: BrickColor; x: number; y: number; layer: number; kind?: 'brickling' | 'fire' | 'car' | 'truck' | 'rock' | 'rope' | 'ice' | 'gem'; hat?: 'fire' | 'police' | 'gorilla' | 'monkey' | 'duck' | 'penguin' | 'torki' | 'cat' | 'rabbit'; sway?: number; small?: boolean; moves?: boolean }[];
  /** Places where a character stands: no brick may be put on them. */
  blocked?: { x: number; y: number; layer: number }[];
  /** Change `key` to send a character along a path; `onWalkDone` fires when it arrives. */
  walk?: { key: number; actorId: string; path: { x: number; y: number; layer: number }[] } | null;
  onWalkDone?: () => void;
  /** Change `key` for a shower of bits at a place: confetti, sparkles, dust or drops. */
  effect?: { key: number; kind: 'confetti' | 'sparkle' | 'dust' | 'splash'; x: number; y: number; layer: number } | null;
  /** The most bricks the child may add on top of `initial`. */
  limit?: number;
}
