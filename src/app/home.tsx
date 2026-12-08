import { router } from 'expo-router';
import { View } from 'react-native';

import { brick, Brickling, Card, Chunky, color, Icon, IconButton, Screen, space, tone, Txt, type IconName, type ToneName } from '@/design';
import { PHASES } from '@/domain/types';
import { Gate } from '@/features/gate';
import { Wordmark } from '@/features/Wordmark';
import { useT } from '@/i18n';
import { hasConsent, useApp } from '@/state';

const FLOW_TINTS = [brick.yellow, brick.orange, brick.red, brick.purple, brick.blue, brick.green];

function Tile({ icon, title, hint, toneName, onPress, testID }: { icon: IconName; title: string; hint: string; toneName: ToneName; onPress: () => void; testID: string }) {
  const tn = tone[toneName];
  return (
    <Chunky onPress={onPress} accessibilityLabel={title} testID={testID} style={{ flexGrow: 1, flexBasis: 210 }} faceStyle={{ padding: space.lg, gap: space.sm, minHeight: 132 }}>
      <View style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: tn.tint, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} tint={tn.deep} size={28} />
      </View>
      <View>
        <Txt variant="heading">{title}</Txt>
        <Txt variant="small" tint={color.inkSoft}>
          {hint}
        </Txt>
      </View>
    </Chunky>
  );
}

export default function Home() {
  const { t } = useT();
  const learners = useApp((s) => s.learners);
  const groups = useApp((s) => s.groups);
  const active = useApp((s) => s.activeSession);
  const setUnlocked = useApp((s) => s.setUnlocked);

  const ready = groups.some((g) => g.learnerIds.every((id) => learners.some((l) => l.id === id && hasConsent(l))));
  const activeGroup = active ? groups.find((g) => g.id === active.groupId) : undefined;
  const faces = learners.slice(0, 3);

  return (
    <Gate>
      <Screen
        header={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 }}>
            <View style={{ flex: 1 }}>
              <Wordmark size="sm" />
            </View>
            <IconButton icon="gear" label={t('home.settings')} onPress={() => router.push('/settings')} />
            <IconButton
              icon="lock"
              label={t('home.lock')}
              onPress={() => {
                setUnlocked(false);
                router.replace('/');
              }}
            />
          </View>
        }>
        <Chunky
          tone={active ? 'sky' : 'go'}
          depth="lg"
          round="xl"
          onPress={() => router.push(active ? '/session/run' : ready ? '/session/new' : learners.length < 3 ? '/learners' : '/groups')}
          accessibilityLabel={active ? t('home.resume') : t('home.startSession')}
          testID="home-start"
          faceStyle={{ padding: space.xl, flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 148 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="small" tint="rgba(255,255,255,0.85)" style={{ fontSize: 16 }}>
              {t('home.hello')}
            </Txt>
            <Txt variant="title" tint={color.white}>
              {active ? t('home.resume') : t('home.startSession')}
            </Txt>
            <Txt tint="rgba(255,255,255,0.9)">
              {active ? t('home.resumeHint', { group: activeGroup?.name ?? '' }) : ready ? t('home.startHint') : t('home.needGroup')}
            </Txt>
          </View>
          <View style={{ flexDirection: 'row', direction: 'ltr' }}>
            {(faces.length ? faces.map((l) => l.avatar) : (['yellow', 'red', 'blue'] as const)).map((tint, i) => (
              <View key={i} style={{ marginStart: i ? -18 : 0, marginTop: i === 1 ? 0 : 14 }}>
                <Brickling tint={tint} size={64} />
              </View>
            ))}
          </View>
        </Chunky>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.lg }}>
          <Tile icon="person" toneName="warn" title={t('home.builders')} hint={t('home.buildersCount', { count: learners.length })} onPress={() => router.push('/learners')} testID="home-builders" />
          <Tile icon="group" toneName="stop" title={t('home.groups')} hint={t('home.groupsCount', { count: groups.length })} onPress={() => router.push('/groups')} testID="home-groups" />
          <Tile icon="chart" toneName="sky" title={t('home.progress')} hint={t('home.progressHint')} onPress={() => router.push('/progress')} testID="home-progress" />
          <Tile icon="chat" toneName="grape" title={t('home.board')} hint={t('home.boardHint')} onPress={() => router.push('/board')} testID="home-board" />
        </View>

        <Card>
          <View>
            <Txt variant="heading">{t('home.flowTitle')}</Txt>
            <Txt variant="small" tint={color.inkSoft}>
              {t('home.flowHint')}
            </Txt>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {PHASES.map((p, i) => (
              <View key={p} style={{ flexGrow: 1, flexBasis: 132, backgroundColor: color.paper, borderRadius: 18, padding: space.md, gap: 2 }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: FLOW_TINTS[i].top, borderBottomWidth: 4, borderBottomColor: FLOW_TINTS[i].dark, alignItems: 'center', justifyContent: 'center' }}>
                  <Txt variant="label">{i + 1}</Txt>
                </View>
                <Txt variant="bodyBold">{t(`phases.${p}`)}</Txt>
                <Txt variant="small" tint={color.inkSoft}>
                  {t(`home.flow.${p}`)}
                </Txt>
              </View>
            ))}
          </View>
        </Card>
      </Screen>
    </Gate>
  );
}
