import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Brickling, Button, Card, Empty, Header, IconButton, Pill, Screen, Sheet, space, Txt } from '@/design';
import type { Group } from '@/domain/types';
import { Gate } from '@/features/gate';
import { useT } from '@/i18n';
import { hasConsent, useApp } from '@/state';

export default function Groups() {
  const { t } = useT();
  const groups = useApp((s) => s.groups);
  const learners = useApp((s) => s.learners);
  const removeGroup = useApp((s) => s.removeGroup);
  const [removing, setRemoving] = useState<Group | null>(null);

  return (
    <Gate>
      <Screen
        header={<Header title={t('groups.title')} />}
        footer={
          <Button label={t('groups.add')} icon="plus" stretch size="lg" disabled={learners.length < 3} onPress={() => router.push('/groups/new')} testID="group-add" />
        }>
        {groups.length === 0 ? (
          <Empty
            art={
              <View style={{ flexDirection: 'row', direction: 'ltr' }}>
                <Brickling tint="red" size={72} />
                <Brickling tint="yellow" size={72} mood="calm" />
                <Brickling tint="blue" size={72} />
              </View>
            }>
            {learners.length < 3 ? t('home.needGroup') : t('groups.empty')}
          </Empty>
        ) : (
          groups.map((g) => {
            const members = g.learnerIds.map((id) => learners.find((l) => l.id === id)).filter((l) => l !== undefined);
            const waiting = members.some((m) => !hasConsent(m));
            return (
              <Card key={g.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1, gap: space.sm }}>
                  <Txt variant="heading">{g.name}</Txt>
                  <View style={{ flexDirection: 'row', gap: space.md, flexWrap: 'wrap' }}>
                    {members.map((m) => (
                      <View key={m.id} style={{ alignItems: 'center' }}>
                        <Brickling tint={m.avatar} size={52} />
                        <Txt variant="small">{m.nickname}</Txt>
                      </View>
                    ))}
                  </View>
                  {waiting ? <Pill label={t('groups.noConsent')} tone="warn" /> : null}
                </View>
                <IconButton icon="trash" label={t('common.delete')} tone="quiet" onPress={() => setRemoving(g)} />
              </Card>
            );
          })
        )}
        <Sheet
          visible={removing !== null}
          title={t('common.delete')}
          body={removing ? t('groups.removeConfirm', { name: removing.name }) : undefined}
          confirmLabel={t('common.delete')}
          confirmTone="stop"
          onClose={() => setRemoving(null)}
          onConfirm={() => {
            if (removing) removeGroup(removing.id);
            setRemoving(null);
          }}
        />
      </Screen>
    </Gate>
  );
}
