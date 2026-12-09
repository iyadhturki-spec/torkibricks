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
}
