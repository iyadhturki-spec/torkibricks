import { router } from 'expo-router';
import { View } from 'react-native';

import { Brickling, Button, Chunky, color, Empty, Header, Icon, Pill, Screen, space, Txt } from '@/design';
import { Gate } from '@/features/gate';
import { useT } from '@/i18n';
import { hasConsent, useApp } from '@/state';

export default function Learners() {
  const { t } = useT();
  const learners = useApp((s) => s.learners);
  return (
    <Gate>
      <Screen
        header={<Header title={t('learners.title')} />}
        footer={<Button label={t('learners.add')} icon="plus" stretch size="lg" onPress={() => router.push('/learners/new')} testID="learner-add" />}>
        {learners.length === 0 ? (
          <Empty art={<Brickling tint="green" size={96} mood="calm" />}>{t('learners.empty')}</Empty>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.lg }}>
            {learners.map((l) => (
              <Chunky
                key={l.id}
                onPress={() => router.push(`/learners/${l.id}`)}
                accessibilityLabel={l.nickname}
                style={{ flexGrow: 1, flexBasis: 280 }}
                faceStyle={{ padding: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <Brickling tint={l.avatar} size={64} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Txt variant="heading" numberOfLines={1}>
                    {l.nickname}
                  </Txt>
                  {hasConsent(l) ? <Pill label={t(`levels.${l.level}`)} tone="go" /> : <Pill label={t('groups.noConsent')} tone="warn" />}
                </View>
                <Icon name="next" tint={color.inkFaint} />
              </Chunky>
            ))}
          </View>
        )}
      </Screen>
    </Gate>
  );
}
