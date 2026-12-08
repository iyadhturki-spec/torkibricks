import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { BrickView, Brickling, Button, Chunky, color, Header, Icon, Pill, Screen, space, Toggle, Txt } from '@/design';
import { CHALLENGES } from '@/domain/challenges';
import { Gate } from '@/features/gate';
import { useT } from '@/i18n';
import { hasConsent, useApp } from '@/state';

export default function NewSession() {
  const { t } = useT();
  const groups = useApp((s) => s.groups);
  const learners = useApp((s) => s.learners);
  const wordHelp = useApp((s) => s.settings.wordHelp);
  const { startSession, setWordHelp } = useApp.getState();

  const usable = groups.filter((g) => g.learnerIds.every((id) => learners.some((l) => l.id === id && hasConsent(l))));
  const [groupId, setGroupId] = useState<string | null>(usable.length === 1 ? usable[0].id : null);
  const [challengeId, setChallengeId] = useState<string | null>(null);

  return (
    <Gate>
      <Screen
        header={<Header title={t('setup.title')} />}
        footer={
          <Button
            label={t('setup.go')}
            iconEnd="next"
            stretch
            size="lg"
            disabled={!groupId || !challengeId}
            onPress={() => {
              if (groupId && challengeId && startSession(groupId, challengeId)) router.replace('/session/run');
            }}
            testID="session-go"
          />
        }>
        <Txt variant="heading">{t('setup.chooseGroup')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {usable.map((g) => {
            const on = g.id === groupId;
            return (
              <Chunky
                key={g.id}
                tone={on ? 'ink' : 'card'}
                onPress={() => setGroupId(g.id)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={g.name}
                testID={`group-${g.name}`}
                style={{ flexGrow: 1, flexBasis: 260 }}
                faceStyle={{ padding: space.md, gap: space.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Txt variant="heading" tint={on ? color.white : color.ink} style={{ flex: 1 }} numberOfLines={1}>
                    {g.name}
                  </Txt>
                  {on ? <Icon name="check" tint={color.white} /> : null}
                </View>
                <View style={{ flexDirection: 'row', gap: space.xs }}>
                  {g.learnerIds.map((id) => {
                    const l = learners.find((x) => x.id === id);
                    return l ? <Brickling key={id} tint={l.avatar} size={44} /> : null;
                  })}
                </View>
              </Chunky>
            );
          })}
        </View>

        <Txt variant="heading">{t('setup.chooseModel')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {CHALLENGES.map((c) => {
            const on = c.id === challengeId;
            return (
              <Chunky
                key={c.id}
                tone={on ? 'ink' : 'card'}
                onPress={() => setChallengeId(c.id)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={t(`challenges.${c.id}`)}
                testID={`model-${c.id}`}
                style={{ flexGrow: 1, flexBasis: 170, maxWidth: 240 }}
                faceStyle={{ padding: space.sm, gap: 4 }}>
                <View style={{ backgroundColor: color.paper, borderRadius: 18, padding: space.sm }}>
                  <BrickView items={c.bricks.map((brick) => ({ brick, isNew: false }))} height={120} />
                </View>
                <View style={{ paddingHorizontal: space.xs, paddingBottom: space.xs, gap: 2 }}>
                  <Txt variant="bodyBold" tint={on ? color.white : color.ink} numberOfLines={1}>
                    {t(`challenges.${c.id}`)}
                  </Txt>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                    <Pill label={t('common.level', { n: c.level })} tone={c.level === 1 ? 'go' : c.level === 2 ? 'warn' : 'stop'} />
                    <Txt variant="small" tint={on ? color.white : color.inkSoft}>
                      {t('common.pieces', { count: c.bricks.length })}
                    </Txt>
                  </View>
                </View>
              </Chunky>
            );
          })}
        </View>

        <Toggle label={t('setup.wordHelp')} value={wordHelp} onChange={setWordHelp} />
      </Screen>
    </Gate>
  );
}
