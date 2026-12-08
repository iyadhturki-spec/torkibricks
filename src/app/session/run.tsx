import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Brickling, Button, Card, Chunky, color, Icon, IconButton, Screen, Sheet, space, Txt } from '@/design';
import { getChallenge } from '@/domain/challenges';
import * as S from '@/domain/session';
import { PHASES, type Learner } from '@/domain/types';
import { Gate } from '@/features/gate';
import { NoticeSheet } from '@/features/session/NoticeSheet';
import { PhaseTrack } from '@/features/session/PhaseTrack';
import { BuildPhase, CheckinPhase, CleanupPhase, FarewellPhase, FreestylePhase, PlanPhase } from '@/features/session/phases';
import { useT } from '@/i18n';
import { useApp } from '@/state';

function Runner() {
  const { t } = useT();
  const session = useApp((s) => s.activeSession);
  const allLearners = useApp((s) => s.learners);
  const { updateSession, finishSession, discardSession, undoLastObservation } = useApp.getState();
  const [noticing, setNoticing] = useState<Learner | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);
  const [help, setHelp] = useState<'ladder' | 'coach' | null>(null);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  if (!session) return <Redirect href="/home" />;
  const challenge = getChallenge(session.challengeId);
  if (!challenge) return <Redirect href="/home" />;

  const learners = session.learnerIds.map((id) => allLearners.find((l) => l.id === id)).filter((l) => l !== undefined);
  const roles = S.currentRoles(session);
  const index = PHASES.indexOf(session.phase);
  const last = index === PHASES.length - 1;
  const canNotice = session.phase === 'build' || session.phase === 'freestyle' || session.phase === 'cleanup';

  return (
    <Screen
      header={
        <View style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <PhaseTrack current={session.phase} />
            </View>
            <IconButton icon="close" label={t('session.end')} tone="quiet" onPress={() => setEnding(true)} />
          </View>
        </View>
      }
      footer={
        <View style={{ gap: space.sm }}>
          {toast ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: color.ink, borderRadius: 18, paddingHorizontal: space.lg, paddingVertical: space.sm }} accessibilityLiveRegion="polite">
              <Icon name="check" tint={color.white} />
              <Txt tint={color.white} style={{ flex: 1 }}>
                {toast}
              </Txt>
              <Button
                label={t('common.undo')}
                tone="card"
                onPress={() => {
                  undoLastObservation();
                  setToast(null);
                }}
              />
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: space.md }}>
            {index > 0 ? <IconButton icon="back" label={t('common.back')} tone="quiet" size={64} onPress={() => updateSession(S.previousPhase)} /> : null}
            <View style={{ flex: 1 }}>
              {last ? (
                <Button
                  label={t('session.finish')}
                  icon="check"
                  size="lg"
                  stretch
                  onPress={() => {
                    finishSession();
                    router.replace('/home');
                  }}
                  testID="session-finish"
                />
              ) : (
                <Button
                  label={`${t('common.next')}: ${t(`phases.${PHASES[index + 1]}`)}`}
                  iconEnd="next"
                  size="lg"
                  stretch
                  tone={session.phase === 'build' && !session.buildDone ? 'quiet' : 'go'}
                  onPress={() => updateSession(S.nextPhase)}
                  testID="phase-next"
                />
              )}
            </View>
          </View>
        </View>
      }>
      {session.phase === 'checkin' ? <CheckinPhase session={session} learners={learners} /> : null}
      {session.phase === 'plan' ? <PlanPhase challenge={challenge} learners={learners} roles={roles} /> : null}
      {session.phase === 'build' ? <BuildPhase session={session} challenge={challenge} learners={learners} roles={roles} onNotice={setNoticing} /> : null}
      {session.phase === 'freestyle' ? <FreestylePhase /> : null}
      {session.phase === 'cleanup' ? <CleanupPhase /> : null}
      {session.phase === 'farewell' ? <FarewellPhase session={session} learners={learners} /> : null}

      {canNotice ? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, flexWrap: 'wrap' }}>
            <Txt variant="heading">{t('session.notice')}</Txt>
            {learners.map((l) => (
              <Chunky
                key={l.id}
                tone="quiet"
                depth="sm"
                round="md"
                onPress={() => setNoticing(l)}
                accessibilityLabel={`${t('session.notice')}: ${l.nickname}`}
                testID={`notice-${l.nickname}`}
                faceStyle={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, minHeight: 52 }}>
                <Brickling tint={l.avatar} size={36} />
                <Txt variant="bodyBold">{l.nickname}</Txt>
              </Chunky>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: space.md, flexWrap: 'wrap' }}>
            <Button label={t('session.ladderTitle')} tone="card" icon="chat" onPress={() => setHelp('ladder')} />
            <Button label={t('session.coachTitle')} tone="card" icon="star" onPress={() => setHelp('coach')} />
          </View>
        </Card>
      ) : null}

      <NoticeSheet
        learner={noticing}
        role={noticing && session.phase === 'build' ? roles[noticing.id] : undefined}
        locked={noticing ? Boolean(session.locks[noticing.id]) : false}
        onLock={noticing ? (lock) => updateSession((s) => S.setLock(s, noticing.id, lock ? roles[noticing.id] : null)) : undefined}
        onClose={() => setNoticing(null)}
        onLogged={(l) => {
          setNoticing(null);
          setToast(t('session.logged', { name: l.nickname }));
        }}
      />

      <Sheet visible={help !== null} title={help === 'ladder' ? t('session.ladderTitle') : t('session.coachTitle')} onClose={() => setHelp(null)}>
        <View style={{ gap: space.sm }}>
          {[1, 2, 3, 4].map((n) => (
            <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: help === 'ladder' ? color.sky : color.grape, alignItems: 'center', justifyContent: 'center' }}>
                <Txt variant="bodyBold" tint={color.white}>
                  {n}
                </Txt>
              </View>
              <Txt variant="bodyBold" style={{ flex: 1 }}>
                {t(`session.${help ?? 'ladder'}${n}`)}
              </Txt>
            </View>
          ))}
        </View>
      </Sheet>

      <Sheet
        visible={ending}
        title={t('session.end')}
        body={t('session.endConfirm')}
        confirmLabel={t('session.end')}
        confirmTone="go"
        onClose={() => setEnding(false)}
        onConfirm={() => {
          setEnding(false);
          finishSession();
          router.replace('/home');
        }}>
        <Button
          label={t('session.discard')}
          icon="trash"
          tone="stop"
          onPress={() => {
            setEnding(false);
            discardSession();
            router.replace('/home');
          }}
        />
      </Sheet>
    </Screen>
  );
}

export default function RunSession() {
  return (
    <Gate>
      <Runner />
    </Gate>
  );
}
