import type { Brick, PieceKind } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

export interface Builder3DProps {
  colors: BrickColor[];
  /** [short side, long side] */
  sizes: [number, number][];
  /** The kinds of piece on offer. Left out: bricks only, in the `sizes` given. Other kinds come in their catalogue sizes. */
  kinds?: PieceKind[];
  /** Studs along each side of the table. Left out: the small table, 12. A bigger table can be travelled: slide, zoom, home, little map. */
  size?: number;
  initial?: Brick[];
  onChange?: (bricks: Brick[]) => void;
  /** Lock the table, e.g. while a goal is being shown. */
  locked?: boolean;
  height?: number;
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
