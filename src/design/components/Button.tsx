import { View } from 'react-native';

import { ADULT_TARGET, LEARNER_TARGET, space, tone, type ToneName } from '../tokens';
import { Chunky } from './Chunky';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  tone?: ToneName;
  icon?: IconName;
  iconEnd?: IconName;
  size?: 'md' | 'lg';
  disabled?: boolean;
  stretch?: boolean;
  center?: boolean;
  testID?: string;
}

export function Button({ label, onPress, tone: toneName = 'go', icon, iconEnd, size = 'md', disabled, stretch, center, testID }: ButtonProps) {
  const t = tone[toneName];
  const height = size === 'lg' ? LEARNER_TARGET : ADULT_TARGET + 4;
  return (
    <Chunky
      tone={toneName}
      onPress={onPress}
      disabled={disabled}
      depth={size === 'lg' ? 'lg' : 'md'}
      round={size === 'lg' ? 'lg' : 'md'}
      accessibilityLabel={label}
      testID={testID}
      style={{ alignSelf: stretch ? 'stretch' : center ? 'center' : 'flex-start' }}
      faceStyle={{
        minHeight: height,
        paddingHorizontal: size === 'lg' ? space.xxl : space.xl,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.sm,
      }}>
      {icon ? <Icon name={icon} tint={t.onFace} size={size === 'lg' ? 26 : 22} /> : null}
      <Txt variant="button" tint={t.onFace} style={size === 'lg' ? { fontSize: 22, lineHeight: 30 } : undefined}>
        {label}
      </Txt>
      {iconEnd ? <Icon name={iconEnd} tint={t.onFace} size={size === 'lg' ? 26 : 22} /> : null}
    </Chunky>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  tone: toneName = 'card',
  size = ADULT_TARGET,
  testID,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  tone?: ToneName;
  size?: number;
  testID?: string;
}) {
  const t = tone[toneName];
  return (
    <Chunky
      tone={toneName}
      onPress={onPress}
      depth="sm"
      round="md"
      accessibilityLabel={label}
      testID={testID}
      style={{ width: size, height: size + 4 }}
      faceStyle={{ alignItems: 'center', justifyContent: 'center' }}>
      <View>
        <Icon name={icon} tint={t.onFace} />
      </View>
    </Chunky>
  );
}
