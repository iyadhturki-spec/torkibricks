import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Button, color, space, Txt } from '@/design';
import { useT } from '@/i18n';

/**
 * A visual timer: a coloured disc that empties as time passes. It shows time as a shape,
 * not as counting numbers, and never flashes when it ends.
 */
export function VisualTimer({ minutes, size = 200 }: { minutes: number; size?: number }) {
  const { t } = useT();
  const total = minutes * 60;
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [left, setLeft] = useState(total);

  useEffect(() => {
    if (endsAt === null) return;
    const tick = () => setLeft(Math.max(0, Math.round((endsAt - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  const fraction = left / total;
  const r = 25;
  const circumference = 2 * Math.PI * r;
  const running = endsAt !== null;
  const done = running && left === 0;
  const fill = fraction > 0.34 ? color.go : color.warn;

  return (
    <View style={{ alignItems: 'center', gap: space.md }}>
      <View style={{ width: size, height: size }} accessibilityRole="timer" accessibilityLabel={done ? t('session.timeUp') : t('session.timeLeft', { count: Math.ceil(left / 60) })}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Circle cx="50" cy="53" r="46" fill={color.quietDeep} />
          <Circle cx="50" cy="50" r="46" fill={color.white} />
          {/* A stroke as wide as the radius draws a pie slice. */}
          <Circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={fill}
            strokeWidth={r * 2 - 10}
            strokeDasharray={`${circumference * fraction} ${circumference}`}
            transform="rotate(-90 50 50)"
          />
          <Circle cx="50" cy="50" r="7" fill={color.ink} />
        </Svg>
      </View>
      {running ? (
        <Txt variant="heading" center>
          {done ? t('session.timeUp') : t('session.timeLeft', { count: Math.ceil(left / 60) })}
        </Txt>
      ) : (
        <Button label={t('session.startTimer')} icon="timer" tone="sky" onPress={() => setEndsAt(Date.now() + total * 1000)} testID="timer-start" />
      )}
    </View>
  );
}
