import { View } from 'react-native';

import type { Brick } from '@/domain/challenges';
import { bounds } from '@/domain/iso';
import { BrickView, Txt } from '@/design';

import type { Visual } from '../types';

/** Draws a choice or a prompt: a few bricks, or a big number. */
/** The largest drawing among several, so all of them can be shown at the same scale. */
export function sharedScale(models: Brick[][]): { width: number; height: number } {
  let width = 1;
  let height = 1;
  for (const m of models) {
    const b = bounds(m);
    width = Math.max(width, b.width);
    height = Math.max(height, b.height);
  }
  return { width, height };
}

export function VisualView({ visual, height = 96, scaleBox }: { visual: Visual; height?: number; scaleBox?: { width: number; height: number } }) {
  if (visual.type === 'number') {
    return (
      <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
        <Txt variant="giant" center>
          {visual.value}
        </Txt>
      </View>
    );
  }
  return (
    <View style={{ height, direction: 'ltr' }}>
      <BrickView items={visual.bricks.map((brick) => ({ brick, isNew: false }))} dimOld={false} height={height} scaleBox={scaleBox} />
    </View>
  );
}
