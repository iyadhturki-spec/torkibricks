import { View } from 'react-native';

import { Brickling, Chunky, Icon, RoleIcon, roleTone, space, tone, Txt } from '@/design';
import type { Learner, Role } from '@/domain/types';
import { useT } from '@/i18n';

export function RoleBadge({ role, size = 56 }: { role: Role; size?: number }) {
  const tn = tone[roleTone[role]];
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.34, backgroundColor: tn.deep, alignItems: 'center', justifyContent: 'center' }}>
      <RoleIcon role={role} size={size * 0.68} />
    </View>
  );
}

/** One builder and their job for this round. Big enough to read from across the table. */
export function RoleCard({
  learner,
  role,
  locked,
  onPress,
  compact,
}: {
  learner: Learner;
  role: Role;
  locked?: boolean;
  onPress?: () => void;
  compact?: boolean;
}) {
  const { t } = useT();
  const toneName = roleTone[role];
  const tn = tone[toneName];
  return (
    <Chunky
      tone={toneName}
      onPress={onPress}
      depth="md"
      accessibilityLabel={`${learner.nickname}: ${t(`roles.${role}`)}`}
      testID={`role-${role}`}
      style={{ flexGrow: 1, flexBasis: compact ? 150 : 250 }}
      faceStyle={{ padding: space.md, gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <RoleBadge role={role} size={compact ? 44 : 56} />
        <View style={{ flex: 1 }}>
          <Txt variant={compact ? 'heading' : 'title'} tint={tn.onFace} numberOfLines={1}>
            {t(`roles.${role}`)}
          </Txt>
        </View>
        {locked ? <Icon name="pin" tint={tn.onFace} /> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 18, padding: space.sm }}>
        <Brickling tint={learner.avatar} size={compact ? 40 : 52} />
        <Txt variant="heading" numberOfLines={1} style={{ flex: 1 }}>
          {learner.nickname}
        </Txt>
      </View>
      {!compact ? (
        <View>
          <Txt variant="bodyBold" tint={tn.onFace}>
            {t(`roles.${role}Job`)}
          </Txt>
          <Txt variant="small" tint={tn.onFace} style={{ opacity: 0.9 }}>
            {t(`roles.${role}Rule`)}
          </Txt>
        </View>
      ) : null}
    </Chunky>
  );
}

