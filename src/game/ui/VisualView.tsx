import { View } from 'react-native';

import type { Brick } from '@/domain/challenges';
import { bounds } from '@/domain/iso';
import { brick as brickTint, BrickView, color, Txt } from '@/design';

import type { Visual } from '../types';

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

/** Draws a choice or a prompt: a few bricks, a big number, or a plate seen from above. */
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
  if (visual.type === 'top') {
    // A plate seen from straight above: one square per stud. Never mirrored.
    const cell = Math.floor((height - 12) / visual.size);
    const side = cell * visual.size;
    return (
      <View style={{ height, alignItems: 'center', justifyContent: 'center', direction: 'ltr' }}>
        <View style={{ width: side + 8, height: side + 8, borderRadius: 12, backgroundColor: color.quiet, padding: 4 }}>
          <View style={{ width: side, height: side }}>
            {visual.cells.map((c) => (
              <View
                key={`${c.x}-${c.y}`}
                style={{
                  position: 'absolute',
                  left: c.x * cell,
                  top: c.y * cell,
                  width: cell,
                  height: cell,
                  backgroundColor: brickTint[c.color].top,
                  borderWidth: 1,
                  borderColor: brickTint[c.color].side,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <View style={{ width: cell * 0.56, height: cell * 0.56, borderRadius: cell, backgroundColor: brickTint[c.color].stud, borderWidth: 1.5, borderColor: brickTint[c.color].side }} />
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  }
  return (
    <View style={{ height, direction: 'ltr' }}>
      <BrickView items={visual.bricks.map((brick) => ({ brick, isNew: false }))} dimOld={false} height={height} scaleBox={scaleBox} />
    </View>
  );
}
