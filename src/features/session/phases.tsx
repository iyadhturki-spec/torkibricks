import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';

import { BrickView, Brickling, Button, Card, Chunky, color, Icon, Pill, space, tone, Txt } from '@/design';
import { bricksUpTo, sizeLabel, type Challenge } from '@/domain/challenges';
import { EVALUATION_ITEMS } from '@/domain/observations';
import * as S from '@/domain/session';
import { RATINGS, type Learner, type Mood, type Rating, type Role, type Session } from '@/domain/types';
import { useT } from '@/i18n';
import { useApp } from '@/state';

import { RoleCard } from './RoleCard';
import { VisualTimer } from './VisualTimer';

const MOODS: Mood[] = ['calm', 'okay', 'wobbly'];

export function CheckinPhase({ session, learners }: { session: Session; learners: Learner[] }) {
  const { t } = useT();
  const updateSession = useApp((s) => s.updateSession);
  return (
    <>
      <View>
        <Txt variant="title">{t('session.checkinTitle')}</Txt>
        <Txt tint={color.inkSoft}>{t('session.checkinHint')}</Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.lg }}>
        {learners.map((l) => {
          const mood = session.moods[l.id];
          return (
            <Card key={l.id} style={{ alignItems: 'center' }} outerStyle={{ minWidth: 250, flexGrow: 1 }}>
              <Txt variant="heading">{l.nickname}</Txt>
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                {MOODS.map((m) => {
                  const on = mood === m;
                  return (
                    <Pressable
                      key={m}
                      onPress={() => updateSession((s) => S.setMood(s, l.id, m))}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={`${l.nickname}: ${t(`session.moods.${m}`)}`}
                      testID={`mood-${l.nickname}-${m}`}
                      style={{
                        alignItems: 'center',
                        padding: space.sm,
                        minWidth: 76,
                        borderRadius: 22,
                        borderWidth: 3,
                        borderColor: on ? color.ink : 'transparent',
                        backgroundColor: on ? color.paperDeep : 'transparent',
                      }}>
                      <Brickling tint={l.avatar} mood={m} size={64} faded={Boolean(mood) && !on} />
                      <Txt variant="label">{t(`session.moods.${m}`)}</Txt>
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          );
        })}
      </View>
    </>
  );
}

export function PlanPhase({ challenge, learners, roles }: { challenge: Challenge; learners: Learner[]; roles: Record<string, Role> }) {
  const { t } = useT();
  const rules = t('rules', { returnObjects: true }) as string[];
  return (
    <>
      <View>
        <Txt variant="title">{t('session.planTitle')}</Txt>
        <Txt tint={color.inkSoft}>{t('session.planHint')}</Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.lg }}>
        <Card outerStyle={{ flexGrow: 1, flexBasis: 320 }}>
          {rules.map((rule, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: color.warn, borderBottomWidth: 4, borderBottomColor: color.warnDeep, alignItems: 'center', justifyContent: 'center' }}>
                <Txt variant="bodyBold">{i + 1}</Txt>
              </View>
              <Txt variant="bodyBold" style={{ flex: 1 }}>
                {rule}
              </Txt>
            </View>
          ))}
        </Card>
        <Card style={{ alignItems: 'center' }} outerStyle={{ flexGrow: 1, flexBasis: 280 }}>
          <Pill label={t('session.todayModel')} tone="sky" />
          <BrickView items={challenge.bricks.map((brick) => ({ brick, isNew: false }))} height={220} />
          <Txt variant="heading" center>
            {t(`challenges.${challenge.id}`)}
          </Txt>
          <Txt variant="small" tint={color.inkSoft} center>
            {t('common.pieces', { count: challenge.bricks.length })} · {t('common.steps', { count: challenge.steps.length })}
          </Txt>
        </Card>
      </View>
      <Txt variant="heading">{t('session.todayRoles')}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {learners.map((l) => (
          <RoleCard key={l.id} learner={l} role={roles[l.id]} />
        ))}
      </View>
      <Txt tint={color.inkSoft}>{t('session.fairStart')}</Txt>
    </>
  );
}

export function BuildPhase({
  session,
  challenge,
  learners,
  roles,
  onNotice,
}: {
  session: Session;
  challenge: Challenge;
  learners: Learner[];
  roles: Record<string, Role>;
  onNotice: (l: Learner) => void;
}) {
  const { t, rtl } = useT();
  const updateSession = useApp((s) => s.updateSession);
  const wordHelp = useApp((s) => s.settings.wordHelp);
  const [planShown, setPlanShown] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const finished = Boolean(session.buildDone);

  const stepCount = challenge.steps.length;
  const items = bricksUpTo(challenge, session.step);
  const fresh = items.filter((i) => i.isNew);
  const isLast = session.step >= stepCount - 1;

  function next() {
    if (isLast) {
      updateSession((s) => ({ ...s, buildDone: true }));
      setPlanShown(false);
      return;
    }
    const before = session.round;
    const after = S.roundForStep(session.step + 1, stepCount, session.totalRounds);
    updateSession((s) => S.goToStep(s, s.step + 1, stepCount));
    if (after !== before) {
      setSwapping(true);
      setPlanShown(false);
    }
  }

  return (
    <>
      {/* Swapping jobs takes over the whole screen, so nobody misses it. */}
      <Modal visible={swapping} animationType="fade" onRequestClose={() => setSwapping(false)}>
        <View style={{ flex: 1, backgroundColor: color.warn, direction: rtl ? 'rtl' : 'ltr' }}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: space.xl }}>
            <View style={{ width: '100%', maxWidth: 980, gap: space.lg, alignItems: 'center' }}>
              <Icon name="swap" size={64} />
              <Txt variant="display" center>
                {t('session.switchTitle')}
              </Txt>
              <Txt variant="heading" center>
                {t('session.switchHint')}
              </Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, alignSelf: 'stretch' }}>
                {learners.map((l) => (
                  <RoleCard key={l.id} learner={l} role={roles[l.id]} locked={Boolean(session.locks[l.id])} />
                ))}
              </View>
              <Button label={t('session.switchGo')} icon="check" size="lg" tone="ink" center onPress={() => setSwapping(false)} testID="swap-done" />
            </View>
          </ScrollView>
        </View>
      </Modal>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {learners.map((l) => (
          <RoleCard key={l.id} learner={l} role={roles[l.id]} locked={Boolean(session.locks[l.id])} onPress={() => onNotice(l)} compact={planShown} />
        ))}
      </View>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, flexWrap: 'wrap' }}>
          <Txt variant="heading" style={{ flex: 1 }}>
            {finished ? t('session.lastStep') : t('session.buildTitle', { a: session.step + 1, b: stepCount })}
          </Txt>
          <Button
            label={planShown ? t('session.hidePlan') : t('session.showPlan')}
            icon={planShown ? 'eyeOff' : 'eye'}
            tone="sky"
            onPress={() => setPlanShown((v) => !v)}
            testID="plan-toggle"
          />
        </View>

        {/* Progress along the steps, with a marker wherever the jobs swap. */}
        <View style={{ flexDirection: 'row', gap: 4, direction: 'ltr' }}>
          {challenge.steps.map((_, i) => {
            const swapHere = S.switchPoints(stepCount, session.totalRounds).includes(i);
            return (
              <View key={i} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                {swapHere ? <View style={{ width: 4, height: 18, borderRadius: 2, backgroundColor: color.warnDeep }} /> : null}
                <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: i < session.step || finished ? color.go : i === session.step ? color.ink : color.line }} />
              </View>
            );
          })}
        </View>

        {planShown || finished ? (
          <View style={{ backgroundColor: color.paper, borderRadius: 22, padding: space.md }}>
            <BrickView items={finished ? challenge.bricks.map((brick) => ({ brick, isNew: false })) : items} frame={challenge.bricks} height={300} />
          </View>
        ) : (
          <View style={{ backgroundColor: color.paper, borderRadius: 22, padding: space.xl, alignItems: 'center', gap: space.sm }}>
            <Icon name="eyeOff" size={40} tint={color.inkFaint} />
            <Txt center tint={color.inkSoft}>
              {t('session.planHidden')}
            </Txt>
          </View>
        )}

        {planShown && !finished ? (
          <View style={{ gap: space.sm }}>
            <Txt variant="label" tint={color.inkSoft}>
              {t('session.newPieces')}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {fresh.map(({ brick: b }) => (
                <View key={b.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: color.paper, borderRadius: 18, paddingHorizontal: space.md, paddingVertical: space.xs }}>
                  <BrickView items={[{ brick: { ...b, x: 0, y: 0, z: 0 }, isNew: false }]} width={72} height={56} />
                  {wordHelp ? (
                    <Txt variant="bodyBold">
                      {t(`board.colors.${b.color}`)} {sizeLabel(b)}
                    </Txt>
                  ) : null}
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {!finished ? (
          <View style={{ flexDirection: 'row', gap: space.md, flexWrap: 'wrap' }}>
            <Button
              label={t('session.prevStep')}
              icon="back"
              tone="quiet"
              disabled={session.step === 0}
              onPress={() => updateSession((s) => S.goToStep(s, s.step - 1, stepCount))}
              testID="step-prev"
            />
            <Button label={isLast ? t('session.lastStep') : t('session.nextStep')} iconEnd={isLast ? 'check' : 'next'} onPress={next} testID="step-next" />
          </View>
        ) : null}
      </Card>
    </>
  );
}

export function FreestylePhase() {
  const { t } = useT();
  const prompts = t('session.freestylePrompts', { returnObjects: true }) as string[];
  const [index, setIndex] = useState(0);
  return (
    <>
      <View>
        <Txt variant="title">{t('session.freestyleTitle')}</Txt>
        <Txt tint={color.inkSoft}>{t('session.freestyleHint')}</Txt>
      </View>
      <Chunky tone="grape" depth="lg" round="xl" faceStyle={{ padding: space.xxl, alignItems: 'center', gap: space.lg, minHeight: 220, justifyContent: 'center' }}>
        <Icon name="star" size={48} tint={color.white} />
        <Txt variant="display" center tint={color.white}>
          {prompts[index % prompts.length]}
        </Txt>
      </Chunky>
      <Button label={t('session.anotherIdea')} icon="swap" tone="card" onPress={() => setIndex((i) => i + 1)} testID="idea-next" />
    </>
  );
}

export function CleanupPhase() {
  const { t } = useT();
  return (
    <>
      <View>
        <Txt variant="title">{t('session.cleanupTitle')}</Txt>
        <Txt tint={color.inkSoft}>{t('session.cleanupHint')}</Txt>
      </View>
      <Card style={{ alignItems: 'center', paddingVertical: space.xl }}>
        <VisualTimer minutes={5} />
        <Pill label={t('session.cleanupWarn')} tone="warn" />
      </Card>
    </>
  );
}

export function FarewellPhase({ session, learners }: { session: Session; learners: Learner[] }) {
  const { t } = useT();
  const evaluations = useApp((s) => s.evaluations);
  const saveEvaluation = useApp((s) => s.saveEvaluation);
  const [open, setOpen] = useState<string | null>(learners[0]?.id ?? null);

  return (
    <>
      <Chunky tone="go" depth="lg" round="xl" faceStyle={{ padding: space.xl, alignItems: 'center', gap: space.sm }}>
        <View style={{ flexDirection: 'row', direction: 'ltr' }}>
          {learners.map((l) => (
            <Brickling key={l.id} tint={l.avatar} size={84} />
          ))}
        </View>
        <Txt variant="title" center tint={color.white}>
          {t('session.farewellTitle')}
        </Txt>
        <Txt center tint={color.white}>
          {t('session.farewellHint')}
        </Txt>
      </Chunky>

      <Txt variant="heading">{t('session.review')}</Txt>
      {learners.map((l) => {
        const current = evaluations.find((e) => e.sessionId === session.id && e.learnerId === l.id)?.ratings ?? {};
        const answered = Object.keys(current).length;
        const isOpen = open === l.id;
        return (
          <Card key={l.id}>
            <Pressable
              onPress={() => setOpen(isOpen ? null : l.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              testID={`review-${l.nickname}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 }}>
              <Brickling tint={l.avatar} size={48} />
              <Txt variant="heading" style={{ flex: 1 }}>
                {l.nickname}
              </Txt>
              <Pill label={t('common.of', { a: answered, b: EVALUATION_ITEMS.length })} tone={answered === EVALUATION_ITEMS.length ? 'go' : 'quiet'} />
            </Pressable>
            {isOpen ? (
              <View style={{ gap: space.md }}>
                <Txt tint={color.inkSoft}>{t('session.reviewFor', { name: l.nickname })}</Txt>
                {EVALUATION_ITEMS.map((item) => (
                  <View key={item.key} style={{ gap: 6 }}>
                    <Txt variant="bodyBold">{t(`evaluation.${item.key}`)}</Txt>
                    <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
                      {RATINGS.map((r) => {
                        const on = current[item.key] === r;
                        const onTone = !on ? 'quiet' : r === 'prompted' ? 'warn' : (r === 'often') === item.positive ? 'go' : 'stop';
                        return (
                          <Chunky
                            key={r}
                            tone={onTone}
                            depth="sm"
                            round="md"
                            onPress={() => saveEvaluation(l.id, { ...current, [item.key]: r as Rating })}
                            accessibilityRole="radio"
                            accessibilityState={{ selected: on }}
                            testID={`rate-${item.key}-${r}`}
                            style={{ flexGrow: 1, flexBasis: 90 }}
                            faceStyle={{ minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm }}>
                            <Txt variant="bodyBold" tint={tone[onTone].onFace}>
                              {t(`evaluation.ratings.${r}`)}
                            </Txt>
                          </Chunky>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </Card>
        );
      })}
    </>
  );
}
