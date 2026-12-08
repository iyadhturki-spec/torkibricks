import { router } from 'expo-router';
import { View } from 'react-native';

import { Brickling, Chunky, color, Empty, Header, Icon, Pill, Screen, space, Txt } from '@/design';
import { sessionsWithData } from '@/domain/observations';
import { Gate } from '@/features/gate';
import { useT } from '@/i18n';
import { useApp } from '@/state';

export default function Progress() {
  const { t } = useT();
  const learners = useApp((s) => s.learners);
  const observations = useApp((s) => s.observations);
  const sessions = useApp((s) => s.sessions);

  return (
    <Gate>
      <Screen header={<Header title={t('progress.title')} />}>
        {learners.length === 0 || sessions.length === 0 ? (
          <Empty art={<Brickling tint="purple" size={96} mood="calm" />}>{t('progress.empty')}</Empty>
        ) : (
          learners.map((l) => {
            const mine = observations.filter((o) => o.learnerId === l.id);
            const attended = sessions.filter((s) => s.learnerIds.includes(l.id)).length;
            return (
              <Chunky
                key={l.id}
                onPress={() => router.push(`/progress/${l.id}`)}
                accessibilityLabel={l.nickname}
                testID={`progress-${l.nickname}`}
                faceStyle={{ padding: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <Brickling tint={l.avatar} size={64} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Txt variant="heading">{l.nickname}</Txt>
                  <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
                    <Pill label={t('progress.sessions', { count: attended })} tone="sky" />
                    <Pill label={t('progress.noticed', { count: mine.length })} tone={sessionsWithData(mine) ? 'go' : 'quiet'} />
                  </View>
                </View>
                <Icon name="next" tint={color.inkFaint} />
              </Chunky>
            );
          })
        )}
      </Screen>
    </Gate>
  );
}
