import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';

import { useT } from '@/i18n';

import { ADULT_TARGET, color, font, radius, space, tone, type ToneName } from '../tokens';
import { Button } from './Button';
import { Chunky } from './Chunky';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** Static white card with the same lip as pressable surfaces. */
export function Card({
  children,
  style,
  outerStyle,
  tone: toneName = 'card',
}: {
  children: ReactNode;
  /** Layout of the card's contents. */
  style?: StyleProp<ViewStyle>;
  /** How the card sits among its siblings (flex, width). */
  outerStyle?: StyleProp<ViewStyle>;
  tone?: ToneName;
}) {
  return (
    <Chunky tone={toneName} depth="sm" style={outerStyle} faceStyle={[{ padding: space.lg, gap: space.md }, style]}>
      {children}
    </Chunky>
  );
}

export function Pill({ label, tone: toneName = 'quiet' }: { label: string; tone?: ToneName }) {
  const t = tone[toneName];
  return (
    <View style={{ backgroundColor: t.tint, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 4, alignSelf: 'flex-start' }}>
      <Txt variant="label" tint={toneName === 'quiet' ? color.inkSoft : t.deep}>
        {label}
      </Txt>
    </View>
  );
}

export function Field({
  label,
  hint,
  value,
  onChangeText,
  placeholder,
  maxLength = 24,
  digits = false,
}: {
  label: string;
  hint?: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  /** Opens the number keyboard on phones. */
  digits?: boolean;
}) {
  const { rtl } = useT();
  return (
    <View style={{ gap: space.xs }}>
      <Txt variant="label" tint={color.inkSoft}>
        {label}
      </Txt>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={color.inkFaint}
        maxLength={maxLength}
        inputMode={digits ? 'numeric' : undefined}
        accessibilityLabel={label}
        style={[styles.input, { textAlign: rtl ? 'right' : 'left', writingDirection: rtl ? 'rtl' : 'ltr' }]}
      />
      {hint ? (
        <Txt variant="small" tint={color.inkSoft}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      style={styles.toggleRow}>
      <Txt style={{ flex: 1 }}>{label}</Txt>
      <View style={[styles.track, { backgroundColor: value ? color.go : color.quietDeep, alignItems: value ? 'flex-end' : 'flex-start' }]}>
        <View style={styles.knob}>{value ? <Icon name="check" size={16} tint={color.goDeep} /> : null}</View>
      </View>
    </Pressable>
  );
}

/** Tick-box row, used where an explicit agreement is recorded. */
export function CheckRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      style={styles.toggleRow}>
      <View style={[styles.box, value && { backgroundColor: color.go, borderColor: color.goDeep }]}>
        {value ? <Icon name="check" size={20} tint={color.white} /> : null}
      </View>
      <Txt style={{ flex: 1 }}>{label}</Txt>
    </Pressable>
  );
}

/** A calm confirmation sheet. Replaces system alerts, which behave differently per platform. */
export function Sheet({
  visible,
  title,
  body,
  children,
  onClose,
  confirmLabel,
  confirmTone = 'go',
  onConfirm,
}: {
  visible: boolean;
  title: string;
  body?: string;
  children?: ReactNode;
  onClose: () => void;
  confirmLabel?: string;
  confirmTone?: ToneName;
  onConfirm?: () => void;
}) {
  const { t, rtl } = useT();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.scrim, { direction: rtl ? 'rtl' : 'ltr' }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('common.close')} />
        <View style={styles.sheet}>
          <ScrollView contentContainerStyle={{ padding: space.xl, gap: space.md }} showsVerticalScrollIndicator={false}>
            <Txt variant="heading">{title}</Txt>
            {body ? <Txt tint={color.inkSoft}>{body}</Txt> : null}
            {children}
            <View style={{ flexDirection: 'row', gap: space.md, flexWrap: 'wrap', marginTop: space.sm }}>
              {onConfirm && confirmLabel ? <Button label={confirmLabel} tone={confirmTone} onPress={onConfirm} testID="sheet-confirm" /> : null}
              <Button label={onConfirm ? t('common.cancel') : t('common.close')} tone="quiet" onPress={onClose} testID="sheet-close" />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function Empty({ children, art }: { children: string; art?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xxl, paddingHorizontal: space.xl }}>
      {art}
      <Txt center tint={color.inkSoft} style={{ maxWidth: 420 }}>
        {children}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: ADULT_TARGET + 6,
    borderRadius: radius.md,
    borderWidth: 2.5,
    borderColor: color.line,
    backgroundColor: color.white,
    paddingHorizontal: space.lg,
    fontFamily: font.bold,
    fontSize: 19,
    color: color.ink,
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: ADULT_TARGET },
  track: { width: 62, height: 36, borderRadius: radius.pill, padding: 4, justifyContent: 'center' },
  knob: { width: 28, height: 28, borderRadius: 14, backgroundColor: color.white, alignItems: 'center', justifyContent: 'center' },
  box: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 2.5,
    borderColor: color.quietDeep,
    backgroundColor: color.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrim: { flex: 1, backgroundColor: 'rgba(42,37,66,0.45)', alignItems: 'center', justifyContent: 'center', padding: space.xl },
  sheet: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '92%',
    backgroundColor: color.paper,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderBottomWidth: 8,
    borderBottomColor: color.paperDeep,
  },
});
