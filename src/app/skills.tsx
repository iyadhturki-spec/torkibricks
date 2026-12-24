import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Chunky, color, Header, Screen, Sheet, space, Toggle, Torki, Txt } from '@/design';
import { AdultGate } from '@/features/AdultGate';
import { CHOICE_KINDS } from '@/game/engine';
import { skillSummary, useGame } from '@/game/progress';
import { SKILL_OF } from '@/game/types';
import { useT } from '@/i18n';

/** For grown-ups: what each game trains, in plain words, and a way to practise any game at any step. Never a required step. */
export default function SkillsRoute() {
  const { t } = useT();
  return (
    <AdultGate title={t('game.grownUps') as string}>
      <Skills />
    </AdultGate>
  );
}

function Skills() {
  const { t } = useT();
  const stars = useGame((s) => s.stars);
  const quiet = useGame((s) => s.quiet);
  const setQuiet = useGame((s) => s.setQuiet);
  const music = useGame((s) => s.music);
  const setMusicOn = useGame((s) => s.setMusicOn);
  const reset = useGame((s) => s.reset);
  const [asking, setAsking] = useState(false);

  return (
    <Screen header={<Header title={t('game.grownUps') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Torki pose="thanks" size={110} />
        <View style={{ flex: 1, gap: space.xs }}>
          <Txt variant="heading">{t('game.skills.title')}</Txt>
          <Txt tint={color.inkSoft}>{t('game.skills.intro')}</Txt>
        </View>
      </View>

      <Button label={t('game.report.open')} icon="chart" size="lg" stretch onPress={() => router.push('/report' as Href)} testID="skills-report" />
      <Button label={t('game.share.title')} tone="card" size="lg" stretch onPress={() => router.push('/share' as Href)} testID="skills-share" />

      <Button label={t('game.privacy.title')} icon="lock" tone="card" size="lg" stretch onPress={() => router.push('/privacy' as Href)} testID="skills-privacy" />

      {skillSummary(stars).map(({ skill, won, total }) => {
        const kinds = CHOICE_KINDS.filter((k) => SKILL_OF[k] === skill);
        return (
          <Chunky key={skill} tone="card" faceStyle={{ padding: space.lg, gap: space.xs }} testID={`skill-${skill}`}>
            <Txt variant="bodyBold">{t(`game.skills.names.${skill}`)}</Txt>
            <Txt variant="small" tint={color.inkSoft}>
              {t(`game.skills.about.${skill}`)}
            </Txt>
            <Txt variant="small">
              <Txt variant="label">{t('game.skills.school')}: </Txt>
              {t(`game.skills.atSchool.${skill}`)}
            </Txt>
            <View style={{ height: 14, borderRadius: 7, backgroundColor: color.quiet, overflow: 'hidden', marginTop: space.xs }}>
              <View style={{ width: `${total ? (won / total) * 100 : 0}%`, height: '100%', backgroundColor: color.go, borderRadius: 7 }} />
            </View>
            <Txt variant="small" tint={color.inkSoft}>
              {t('game.skills.won', { won, total })}
            </Txt>
            {kinds.length > 0 ? (
              <View style={{ gap: space.sm, marginTop: space.sm }}>
                <Txt variant="label" tint={color.inkSoft}>
                  {t('game.skills.practice')}
                </Txt>
                {kinds.map((kind) => (
                  <View key={kind} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
                    <Txt variant="bodyBold" style={{ flexGrow: 1, flexBasis: 110 }}>
                      {t(`game.kinds.${kind}`)}
                    </Txt>
                    {([1, 2, 3] as const).map((tier) => {
                      const id = `practice-${kind}-${tier}`;
                      return (
                        <Chunky
                          key={tier}
                          tone={stars[id] ? 'go' : 'quiet'}
                          depth="sm"
                          round="md"
                          onPress={() => router.push(`/play/${id}` as Href)}
                          accessibilityLabel={`${t(`game.kinds.${kind}`)} ${tier}`}
                          testID={id}
                          style={{ width: 52 }}
                          faceStyle={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
                          <Txt variant="bodyBold" tint={stars[id] ? color.white : color.ink}>
                            {tier}
                          </Txt>
                        </Chunky>
                      );
                    })}
                  </View>
                ))}
              </View>
            ) : null}
          </Chunky>
        );
      })}

      <Txt variant="small" tint={color.inkSoft} center>
        {t('game.skills.practiceHint')}
      </Txt>

      <Chunky tone="card" faceStyle={{ padding: space.lg, gap: space.sm }}>
        <Toggle label={t('game.skills.sound') as string} value={!quiet} onChange={(on) => setQuiet(!on)} />
        <Toggle label={t('game.skills.music') as string} value={music} onChange={setMusicOn} />
        <Txt variant="small" tint={color.inkSoft}>
          {t('game.skills.privacy')}
        </Txt>
      </Chunky>
      <Button label={t('game.skills.reset')} icon="trash" tone="quiet" center onPress={() => setAsking(true)} testID="skills-reset" />
      <Sheet
        visible={asking}
        title={t('game.skills.reset') as string}
        body={t('game.skills.resetBody') as string}
        confirmLabel={t('game.skills.resetYes') as string}
        confirmTone="stop"
        onClose={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          reset();
        }}
      />
    </Screen>
  );
}
