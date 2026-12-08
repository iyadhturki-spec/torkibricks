import { View } from 'react-native';

import { color, Icon, Txt } from '@/design';
import { PHASES, type Phase } from '@/domain/types';
import { useT } from '@/i18n';

/** The visual schedule: always visible, so everyone can see what comes next. */
export function PhaseTrack({ current }: { current: Phase }) {
  const { t } = useT();
  const index = PHASES.indexOf(current);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start' }} accessibilityRole="progressbar" accessibilityLabel={t(`phases.${current}`)}>
      {PHASES.map((p, i) => {
        const done = i < index;
        const now = i === index;
        return (
          <View key={p} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' }}>
              <View style={{ flex: 1, height: 5, backgroundColor: i === 0 ? 'transparent' : done || now ? color.go : color.line }} />
              <View
                style={{
                  width: now ? 34 : 24,
                  height: now ? 34 : 24,
                  borderRadius: 17,
                  backgroundColor: now ? color.ink : done ? color.go : color.paperDeep,
                  borderBottomWidth: now ? 0 : 4,
                  borderBottomColor: done ? color.goDeep : color.quietDeep,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                {done ? <Icon name="check" size={14} tint={color.white} /> : now ? <Txt variant="label" tint={color.white}>{i + 1}</Txt> : null}
              </View>
              <View style={{ flex: 1, height: 5, backgroundColor: i === PHASES.length - 1 ? 'transparent' : done ? color.go : color.line }} />
            </View>
            <Txt variant="label" center tint={now ? color.ink : color.inkFaint} numberOfLines={1} style={{ fontSize: now ? 14 : 12 }}>
              {t(`phases.${p}`)}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

