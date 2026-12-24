import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Share, View } from 'react-native';

import { Button, Chunky, color, Header, Screen, space, Torki, Txt } from '@/design';
import { AdultGate } from '@/features/AdultGate';
import { report, type Stage, stickers, useGame } from '@/game/progress';
import { useT } from '@/i18n';

const STAGE_TINT: Record<Stage, string> = { none: color.quietDeep, started: color.warn, growing: color.sky, strong: color.go };

/**
 * A one-page record of play for a parent to print or send to a teacher or therapist.
 * It carries no name and nothing leaves the device unless the grown-up shares it.
 */
export default function ReportRoute() {
  const { t } = useT();
  return (
    <AdultGate title={t('game.report.title') as string}>
      <Report />
    </AdultGate>
  );
}

function Report() {
  const { t, language } = useT();
  const stars = useGame((s) => s.stars);
  const streak = useGame((s) => s.streak);
  const [copied, setCopied] = useState(false);
  const r = report(stars);
  const won = stickers(stars).filter((s) => s.earned).length;
  const date = new Date().toLocaleDateString(language === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const name = (skill: string) => t(`game.skills.names.${skill}`) as string;
  const summary = t('game.report.summary', { won: r.won, total: r.total, stars: r.stars, stickers: won }) as string;

  const asText = [
    t('game.report.app'),
    t('game.report.date', { date }),
    summary,
    streak > 1 ? t('game.streak', { count: streak }) : '',
    '',
    ...r.skills.map((s) => `${name(s.skill)}: ${t(`game.report.stages.${s.stage}`)} (${s.won}/${s.total})`),
    '',
    r.strongest.length ? `${t('game.report.strongest')}: ${r.strongest.map(name).join(', ')}` : '',
    r.next.length ? `${t('game.report.next')}: ${r.next.map(name).join(', ')}` : '',
    '',
    t('game.report.note'),
  ]
    .filter((line, i, all) => line !== '' || all[i - 1] !== '')
    .join('\n');

  const print = () => {
    try {
      (globalThis as { print?: () => void }).print?.();
    } catch {
      // Printing is not available here; the text copy still works.
    }
  };
  const copy = async () => {
    if (Platform.OS !== 'web') {
      // On a phone or tablet: the system share sheet (mail, messages, save to files).
      try {
        await Share.share({ message: asText });
      } catch {
        // The grown-up closed the sheet.
      }
      return;
    }
    try {
      await (globalThis as { navigator?: Navigator }).navigator?.clipboard?.writeText(asText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Screen header={<Header title={t('game.report.title') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <Chunky tone="card" faceStyle={{ padding: space.lg, gap: space.md }} testID="report">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Torki pose="stand" size={96} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="title">{t('game.report.app')}</Txt>
            <Txt variant="small" tint={color.inkSoft}>
              {t('game.report.date', { date })}
            </Txt>
            <Txt variant="bodyBold" testID="report-summary">
              {r.won ? summary : t('game.report.nothing')}
            </Txt>
            {streak > 1 ? <Txt tint={color.go}>{t('game.streak', { count: streak })}</Txt> : null}
          </View>
        </View>

        <Txt variant="heading">{t('game.report.skillsTitle')}</Txt>
        {r.skills.map((s) => (
          <View key={s.skill} style={{ gap: 4 }} testID={`report-${s.skill}-${s.stage}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md, flexWrap: 'wrap' }}>
              <Txt variant="bodyBold">{name(s.skill)}</Txt>
              <Txt variant="label" tint={color.inkSoft}>
                {t(`game.report.stages.${s.stage}`)} · {s.won}/{s.total}
              </Txt>
            </View>
            <View style={{ height: 14, borderRadius: 7, backgroundColor: color.quiet, overflow: 'hidden' }}>
              <View style={{ width: `${s.total ? (s.won / s.total) * 100 : 0}%`, height: '100%', backgroundColor: STAGE_TINT[s.stage], borderRadius: 7 }} />
            </View>
          </View>
        ))}

        {r.strongest.length ? (
          <View>
            <Txt variant="label" tint={color.inkSoft}>
              {t('game.report.strongest')}
            </Txt>
            <Txt variant="bodyBold">{r.strongest.map(name).join(' · ')}</Txt>
          </View>
        ) : null}
        {r.next.length ? (
          <View>
            <Txt variant="label" tint={color.inkSoft}>
              {t('game.report.next')}
            </Txt>
            <Txt variant="bodyBold">{r.next.map(name).join(' · ')}</Txt>
          </View>
        ) : null}

        <Txt variant="small" tint={color.inkSoft}>
          {t('game.report.note')}
        </Txt>
      </Chunky>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, justifyContent: 'center' }}>
        {Platform.OS === 'web' ? <Button label={t('game.report.print')} icon="chart" onPress={print} testID="report-print" /> : null}
        <Button
          label={Platform.OS !== 'web' ? t('game.report.share') : copied ? t('game.report.copied') : t('game.report.copy')}
          tone={Platform.OS === 'web' ? 'card' : 'go'}
          onPress={copy}
          testID="report-copy"
        />
      </View>
    </Screen>
  );
}
