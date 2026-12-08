import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  Brickling,
  Button,
  Card,
  CheckRow,
  Chunky,
  color,
  Field,
  Header,
  Screen,
  Sheet,
  space,
  Toggle,
  Txt,
} from '@/design';
import { nowIso } from '@/data/id';
import { LEVELS, type AgeBand, type AvatarColor } from '@/domain/types';
import { Gate } from '@/features/gate';
import { useT } from '@/i18n';
import { hasConsent, useApp } from '@/state';

const AVATARS: AvatarColor[] = ['blue', 'yellow', 'red', 'green', 'purple', 'orange'];
const AGES: AgeBand[] = ['6-8', '9-11', '12-14'];
export const CONSENT_VERSION = '2026-12';

export default function LearnerForm() {
  const { t, language } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const existing = useApp((s) => s.learners.find((l) => l.id === id));
  const { addLearner, updateLearner, removeLearner, setSensory, setLevel } = useApp.getState();
  const isNew = !existing;

  const [nickname, setNickname] = useState(existing?.nickname ?? '');
  const [avatar, setAvatar] = useState<AvatarColor>(existing?.avatar ?? 'blue');
  const [ageBand, setAgeBand] = useState<AgeBand>(existing?.ageBand ?? '6-8');
  const [guardian, setGuardian] = useState(existing?.consent?.guardianName ?? '');
  const [agreed, setAgreed] = useState(existing ? hasConsent(existing) : false);
  const [confirming, setConfirming] = useState(false);

  const consentOk = agreed && guardian.trim().length > 1;
  const canSave = nickname.trim().length > 0;

  function save() {
    const consent = consentOk
      ? existing?.consent && hasConsent(existing) && existing.consent.guardianName === guardian.trim()
        ? existing.consent
        : { guardianName: guardian.trim(), scopes: ['sessions', 'observations', 'reports'] as const, version: CONSENT_VERSION, givenAt: nowIso() }
      : null;
    const data = { nickname: nickname.trim(), avatar, ageBand, consent: consent ? { ...consent, scopes: [...consent.scopes] } : null };
    if (existing) updateLearner(existing.id, data);
    else addLearner(data);
    router.back();
  }

  return (
    <Gate>
      <Screen
        header={<Header title={isNew ? t('learners.newTitle') : t('learners.editTitle')} />}
        footer={<Button label={t('common.save')} icon="check" stretch size="lg" disabled={!canSave} onPress={save} testID="learner-save" />}>
        <Card>
          <View style={{ alignItems: 'center' }}>
            <Brickling tint={avatar} size={112} />
          </View>
          <Field label={t('learners.nickname')} hint={t('learners.nicknameHint')} value={nickname} onChangeText={setNickname} maxLength={16} />
          <Txt variant="label" tint={color.inkSoft}>
            {t('learners.brickling')}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {AVATARS.map((a) => (
              <Pressable
                key={a}
                onPress={() => setAvatar(a)}
                accessibilityRole="radio"
                accessibilityState={{ selected: a === avatar }}
                accessibilityLabel={t(`board.colors.${a}`)}
                testID={`avatar-${a}`}
                style={{
                  padding: 6,
                  borderRadius: 22,
                  borderWidth: 3,
                  borderColor: a === avatar ? color.ink : 'transparent',
                  backgroundColor: a === avatar ? color.paperDeep : 'transparent',
                }}>
                <Brickling tint={a} size={56} />
              </Pressable>
            ))}
          </View>
          <Txt variant="label" tint={color.inkSoft}>
            {t('learners.age')}
          </Txt>
          <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
            {AGES.map((a) => (
              <Chunky
                key={a}
                tone={a === ageBand ? 'ink' : 'quiet'}
                depth="sm"
                round="md"
                onPress={() => setAgeBand(a)}
                accessibilityRole="radio"
                accessibilityState={{ selected: a === ageBand }}
                faceStyle={{ paddingHorizontal: space.lg, minHeight: 44, justifyContent: 'center' }}>
                <Txt variant="bodyBold" tint={a === ageBand ? color.white : color.ink}>
                  {t(`learners.ageBands.${a}`)}
                </Txt>
              </Chunky>
            ))}
          </View>
        </Card>

        <Card>
          <Txt variant="heading">{t('learners.consentTitle')}</Txt>
          <Txt tint={color.inkSoft}>{t('learners.consentBody')}</Txt>
          <Field label={t('learners.guardianName')} value={guardian} onChangeText={setGuardian} maxLength={40} />
          <CheckRow label={t('learners.consentGiven')} value={agreed} onChange={setAgreed} />
          {existing?.consent && hasConsent(existing) ? (
            <Txt variant="small" tint={color.goDeep}>
              {t('learners.consentOn', { date: new Date(existing.consent.givenAt).toLocaleDateString(language) })}
            </Txt>
          ) : !consentOk ? (
            <Txt variant="small" tint={color.warnDeep}>
              {t('learners.consentMissing')}
            </Txt>
          ) : null}
        </Card>

        {existing ? (
          <>
            <Card>
              <Txt variant="heading">{t('learners.levelTitle')}</Txt>
              <Txt variant="small" tint={color.inkSoft}>
                {t('learners.levelHint')}
              </Txt>
              <View style={{ gap: space.sm }}>
                {LEVELS.map((lv, i) => {
                  const on = existing.level === lv;
                  return (
                    <Chunky
                      key={lv}
                      tone={on ? 'warn' : 'quiet'}
                      depth="sm"
                      round="md"
                      onPress={() => setLevel(existing.id, lv)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      faceStyle={{ padding: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                      <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: on ? color.white : color.paper, alignItems: 'center', justifyContent: 'center' }}>
                        <Txt variant="bodyBold">{i + 1}</Txt>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Txt variant="bodyBold">{t(`levels.${lv}`)}</Txt>
                        <Txt variant="small" tint={color.inkSoft}>
                          {t(`levels.${lv}Hint`)}
                        </Txt>
                      </View>
                    </Chunky>
                  );
                })}
              </View>
            </Card>

            <Card>
              <Txt variant="heading">{t('learners.sensoryTitle')}</Txt>
              <Toggle label={t('learners.sound')} value={existing.sensory.sound} onChange={(v) => setSensory(existing.id, { sound: v })} />
              <Toggle label={t('learners.reduceMotion')} value={existing.sensory.reduceMotion} onChange={(v) => setSensory(existing.id, { reduceMotion: v })} />
              <Toggle label={t('learners.patterns')} value={existing.sensory.colorPatterns} onChange={(v) => setSensory(existing.id, { colorPatterns: v })} />
              <Toggle
                label={t('learners.smallBoard')}
                value={existing.sensory.boardSize === 'small'}
                onChange={(v) => setSensory(existing.id, { boardSize: v ? 'small' : 'full' })}
              />
            </Card>

            <Button label={t('learners.withdraw')} icon="trash" tone="stop" onPress={() => setConfirming(true)} />
            <Sheet
              visible={confirming}
              title={t('learners.withdraw')}
              body={t('learners.withdrawConfirm', { name: existing.nickname })}
              confirmLabel={t('common.delete')}
              confirmTone="stop"
              onClose={() => setConfirming(false)}
              onConfirm={() => {
                setConfirming(false);
                removeLearner(existing.id);
                router.back();
              }}
            />
          </>
        ) : null}
      </Screen>
    </Gate>
  );
}
