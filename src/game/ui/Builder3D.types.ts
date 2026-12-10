import type { Brick } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

export interface Builder3DProps {
  colors: BrickColor[];
  /** [short side, long side] */
  sizes: [number, number][];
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
  actors?: { id: string; tint: BrickColor; x: number; y: number; layer: number; kind?: 'brickling' | 'fire' | 'car' | 'truck' | 'rock' | 'rope' | 'ice'; hat?: 'fire' | 'police' | 'gorilla' | 'monkey' | 'duck' | 'penguin' | 'torki'; sway?: number }[];
  /** Places where a character stands: no brick may be put on them. */
  blocked?: { x: number; y: number; layer: number }[];
  /** Change `key` to send a character along a path; `onWalkDone` fires when it arrives. */
  walk?: { key: number; actorId: string; path: { x: number; y: number; layer: number }[] } | null;
  onWalkDone?: () => void;
}
