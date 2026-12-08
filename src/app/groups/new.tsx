import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Brickling, Button, Card, color, Field, Header, Icon, Screen, space, Txt } from '@/design';
import { Gate } from '@/features/gate';
import { useT } from '@/i18n';
import { useApp } from '@/state';

export default function NewGroup() {
  const { t } = useT();
  const learners = useApp((s) => s.learners);
  const addGroup = useApp((s) => s.addGroup);
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<string[]>([]);

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 4 ? [...p, id] : p));
  const ok = picked.length >= 3 && name.trim().length > 0;

  return (
    <Gate>
      <Screen
        header={<Header title={t('groups.newTitle')} />}
        footer={
          <Button
            label={picked.length < 3 ? t('groups.needThree') : t('common.save')}
            icon="check"
            stretch
            size="lg"
            disabled={!ok}
            onPress={() => {
              addGroup({ name, learnerIds: picked });
              router.back();
            }}
            testID="group-save"
          />
        }>
        <Card>
          <Field label={t('groups.name')} placeholder={t('groups.namePlaceholder')} value={name} onChangeText={setName} />
          <Txt variant="label" tint={color.inkSoft}>
            {t('groups.pick')}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            {learners.map((l) => {
              const on = picked.includes(l.id);
              return (
                <Pressable
                  key={l.id}
                  onPress={() => toggle(l.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={l.nickname}
                  testID={`pick-${l.nickname}`}
                  style={{
                    alignItems: 'center',
                    padding: space.sm,
                    minWidth: 96,
                    borderRadius: 22,
                    borderWidth: 3,
                    borderColor: on ? color.go : 'transparent',
                    backgroundColor: on ? '#DDF3E9' : color.paper,
                  }}>
                  <Brickling tint={l.avatar} size={64} faded={!on && picked.length >= 4} />
                  <Txt variant="bodyBold">{l.nickname}</Txt>
                  <View style={{ position: 'absolute', top: 6, end: 6, width: 26, height: 26, borderRadius: 13, backgroundColor: on ? color.go : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {on ? <Icon name="check" size={16} tint={color.white} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Card>
      </Screen>
    </Gate>
  );
}
