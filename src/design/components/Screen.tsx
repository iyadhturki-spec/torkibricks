import { useId, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';

import { useT } from '@/i18n';

import { color, MAX_WIDTH, space } from '../tokens';
import { SameLayout } from './SameLayout';

/** The baseplate: a quiet grid of studs behind every screen. */
function Baseplate() {
  // Several screens can be mounted at once, so each needs its own pattern id.
  const id = `studs${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width="44" height="44" patternUnits="userSpaceOnUse">
            <Circle cx="22" cy="22" r="7" fill={color.dot} opacity="0.55" />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  /** Fixed content under the scroll area, e.g. a primary button. */
  footer?: ReactNode;
  header?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  plain?: boolean;
  /** A building screen: no page scrolling, and the content may use the whole width and height. */
  stage?: boolean;
}

export function Screen({ children, scroll = true, footer, header, contentStyle, plain, stage }: ScreenProps) {
  const { rtl } = useT();
  const inner = (
    <View style={[styles.inner, contentStyle]}>{children}</View>
  );
  return (
    <SameLayout>
      <View style={[styles.root, { direction: rtl ? 'rtl' : 'ltr' }]}>
        {!plain && <Baseplate />}
        <SafeAreaView style={styles.safe}>
          {header ? <View style={[styles.bar, stage && styles.stageBar]}>{header}</View> : null}
          {stage ? (
            <View style={[styles.stage, contentStyle]}>{children}</View>
          ) : scroll ? (
            <ScrollView
              style={styles.flex}
              contentContainerStyle={styles.scroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {inner}
            </ScrollView>
          ) : (
            <View style={[styles.flex, styles.fixed]}>{inner}</View>
          )}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </SafeAreaView>
      </View>
    </SameLayout>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.paper },
  safe: { flex: 1 },
  flex: { flex: 1 },
  bar: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: space.lg, paddingTop: space.sm },
  scroll: { flexGrow: 1, alignItems: 'center', paddingBottom: space.xxl },
  fixed: { alignItems: 'center' },
  stageBar: { maxWidth: undefined, paddingHorizontal: space.md, paddingTop: 6 },
  stage: { flex: 1, minHeight: 0, paddingHorizontal: space.md, paddingTop: space.sm, paddingBottom: space.sm, gap: space.sm },
  inner: { width: '100%', maxWidth: MAX_WIDTH, paddingHorizontal: space.lg, paddingTop: space.md, gap: space.lg, flexGrow: 1 },
  footer: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    paddingBottom: space.md,
  },
});
