import { Chunky, color, space, tone, type ToneName, Txt } from '@/design';

import { Stars } from './Stars';

/** One thing to win in a row of them: a big number, a name, and stars once won. What is not open yet is only pale. A child sees what is coming, not a wall of padlocks. */
export function StepTile({ n, label, open, won, face, onPress, testID, basis = 150 }: { n: number; label: string; open: boolean; won: number; face: ToneName; onPress: () => void; testID: string; basis?: number }) {
  const next = open && !won;
  const ink = !open ? color.inkFaint : next ? tone[face].onFace : color.ink;
  return (
    <Chunky
      tone={!open ? 'quiet' : next ? face : 'card'}
      depth="lg"
      onPress={open ? onPress : undefined}
      accessibilityLabel={`${n}. ${label}`}
      testID={testID}
      style={{ flexGrow: 1, flexBasis: basis, maxWidth: 260 }}
      faceStyle={{ padding: space.sm, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 104 }}>
      <Txt variant="title" tint={ink} center>
        {n}
      </Txt>
      <Txt variant="label" tint={ink} center>
        {label}
      </Txt>
      {won ? <Stars count={won} size={18} /> : null}
    </Chunky>
  );
}
