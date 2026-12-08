import { Redirect, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Brickling, Card, color, Header, Pill, Screen, space, tone, Txt, type ToneName } from '@/design';
import { EVALUATION_ITEMS, MIN_SESSIONS_FOR_TREND, summarise } from '@/domain/observations';
import type { Domain, Role } from '@/domain/types';
import { Gate } from '@/features/gate';
import { RoleBadge } from '@/features/session/RoleCard';
import { useT } from '@/i18n';
import { useApp } from '@/state';

const DOMAIN_TONE: Record<Domain, ToneName> = {
  communication: 'sky',
  collaboration: 'go',
  regulation: 'grape',
  visuospatial: 'warn',
  executive: 'stop',
};

const ROLES: Role[] = ['engineer', 'supplier', 'builder', 'leader'];

export default function LearnerProgress() {
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const learner = useApp((s) => s.learners.find((l) => l.id === id));
  const observations = useApp((s) => s.observations);
  const sessions = useApp((s) => s.sessions);
  const evaluations = useApp((s) => s.evaluations);

  if (!learner) return <Redirect href="/progress" />;

  const mine = observations.filter((o) => o.learnerId === learner.id);
  const attended = sessions.filter((s) => s.learnerIds.includes(learner.id));
  const summary = summarise(mine);
  const most = Math.max(1, ...summary.map((s) => s.count));
  const roleCounts = ROLES.map((role) => ({
    role,
    count: attended.reduce((n, s) => n + s.assignments.filter((a) => a.learnerId === learner.id && a.role === role).length, 0),
  })).filter((r) => r.count > 0 || r.role !== 'leader');
  const lastReview = [...evaluations].reverse().find((e) => e.learnerId === learner.id);

  return (
    <Gate>
      <Screen header={<Header title={learner.nickname} />}>
        <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Brickling tint={learner.avatar} size={84} />
          <View style={{ flex: 1, gap: space.xs }}>
            <Pill label={t(`levels.${learner.level}`)} tone="warn" />
            <Txt tint={color.inkSoft}>
              {t('progress.sessions', { count: attended.length })} · {t('progress.noticed', { count: mine.length })}
            </Txt>
          </View>
        </Card>

        <Card>
          {summary.map((s) => {
            const tn = tone[DOMAIN_TONE[s.domain]];
            return (
              <View key={s.domain} style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
                  <Txt variant="bodyBold" style={{ flex: 1 }}>
                    {t(`domains.${s.domain}`)}
                  </Txt>
                  <Txt variant="small" tint={color.inkSoft}>
                    {s.independence === null ? t('progress.nothingYet') : t('progress.onOwn', { pct: Math.round(s.independence * 100) })}
                  </Txt>
                </View>
                <View style={{ height: 18, borderRadius: 9, backgroundColor: color.paperDeep, overflow: 'hidden' }}>
                  <View style={{ width: `${(s.count / most) * 100}%`, height: '100%', borderRadius: 9, backgroundColor: tn.face }} />
                </View>
                <Txt variant="small" tint={color.inkSoft}>
                  {t('progress.noticed', { count: s.count })}
                </Txt>
              </View>
            );
          })}
          {attended.length < MIN_SESSIONS_FOR_TREND ? (
            <Txt variant="small" tint={color.inkSoft}>
              {t('progress.trendWait')}
            </Txt>
          ) : null}
        </Card>

        <Card>
          <Txt variant="heading">{t('progress.rolesHeld')}</Txt>
          <View style={{ flexDirection: 'row', gap: space.lg, flexWrap: 'wrap' }}>
            {roleCounts.map(({ role, count }) => (
              <View key={role} style={{ alignItems: 'center', gap: 4, minWidth: 76 }}>
                <RoleBadge role={role} size={52} />
                <Txt variant="label">{t(`roles.${role}`)}</Txt>
                <Txt variant="heading">{count}</Txt>
              </View>
            ))}
          </View>
        </Card>

        {lastReview ? (
          <Card>
            <Txt variant="heading">{t('progress.lastReview')}</Txt>
            {EVALUATION_ITEMS.filter((item) => lastReview.ratings[item.key]).map((item) => {
              const r = lastReview.ratings[item.key];
              const toneName: ToneName = r === 'prompted' ? 'warn' : (r === 'often') === item.positive ? 'go' : 'stop';
              return (
                <View key={item.key} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                  <Txt style={{ flex: 1 }}>{t(`evaluation.${item.key}`)}</Txt>
                  <Pill label={t(`evaluation.ratings.${r}`)} tone={toneName} />
                </View>
              );
            })}
          </Card>
        ) : null}
      </Screen>
    </Gate>
  );
}
