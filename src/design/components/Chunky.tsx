import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { ADULT_TARGET, lip, radius, tone, type ToneName } from '../tokens';

export interface ChunkyProps {
  tone?: ToneName;
  onPress?: () => void;
  disabled?: boolean;
  depth?: keyof typeof lip;
  round?: keyof typeof radius;
  style?: StyleProp<ViewStyle>;
  faceStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
  accessibilityLabel?: string;
  accessibilityState?: { selected?: boolean; checked?: boolean; disabled?: boolean };
  accessibilityRole?: 'button' | 'radio' | 'checkbox' | 'switch';
  testID?: string;
}

/**
 * The signature surface of the app: a rounded slab with a darker lip underneath, like the
 * side of a brick. When pressed, the face sinks into the lip. No shadow, no glow.
 */
export function Chunky({
  tone: toneName = 'card',
  onPress,
  disabled,
  depth = 'md',
  round = 'lg',
  style,
  faceStyle,
  children,
  accessibilityLabel,
  accessibilityState,
  accessibilityRole = 'button',
  testID,
}: ChunkyProps) {
  const t = tone[toneName];
  const d = lip[depth];
  const r = radius[round];

  if (!onPress) {
    return (
      <View style={[{ borderRadius: r, backgroundColor: t.deep, paddingBottom: d }, style]} testID={testID}>
        <View style={[{ borderRadius: r, backgroundColor: t.face, flexGrow: 1 }, faceStyle]}>{children}</View>
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ ...accessibilityState, disabled: Boolean(disabled) }}
      testID={testID}
      style={[{ minHeight: ADULT_TARGET, opacity: disabled ? 0.45 : 1 }, style]}>
      {({ pressed }) => (
        <View
          style={{
            flex: 1,
            borderRadius: r,
            backgroundColor: t.deep,
            paddingBottom: pressed ? 0 : d,
            marginTop: pressed ? d : 0,
          }}>
          <View style={[{ flex: 1, borderRadius: r, backgroundColor: t.face }, faceStyle]}>{children}</View>
        </View>
      )}
    </Pressable>
  );
}
