import { Text, type TextProps, type TextStyle } from 'react-native';

import { useT } from '@/i18n';

import { color, type, type TypeName } from '../tokens';

export interface TxtProps extends TextProps {
  variant?: TypeName;
  tint?: string;
  center?: boolean;
}

/** All text goes through here so font, colour and reading direction stay consistent. */
export function Txt({ variant = 'body', tint = color.ink, center, style, ...rest }: TxtProps) {
  const { rtl } = useT();
  const align: TextStyle = {
    textAlign: center ? 'center' : rtl ? 'right' : 'left',
    writingDirection: rtl ? 'rtl' : 'ltr',
  };
  return <Text {...rest} style={[type[variant], { color: tint }, align, style]} />;
}
