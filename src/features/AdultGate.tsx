import { router } from 'expo-router';
import { type ReactNode, useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Chunky, color, Field, Header, Screen, space, Torki, Txt } from '@/design';
import { gateQuestion } from '@/game/codes';
import { useT } from '@/i18n';

/** Once answered, the grown-ups pages stay open for a few minutes, so one sum is enough to look around. */
const OPEN_MS = 10 * 60 * 1000;
let openedAt = 0;

/** A times sum before anything for grown-ups: settings, reports, codes and erasing. It keeps small children out; it keeps no secret. */
export function AdultGate({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useT();
  const question = useMemo(() => gateQuestion(Math.floor(Math.random() * 1000)), []);
  const [answer, setAnswer] = useState('');
  const [wrong, setWrong] = useState(false);
  const [open, setOpen] = useState(() => Date.now() - openedAt < OPEN_MS);
  if (open) return <>{children}</>;
  return (
    <Screen header={<Header title={title} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <Chunky tone="card" faceStyle={{ padding: space.lg, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Torki size={84} pose="stand" />
          <Txt variant="bodyBold" style={{ flex: 1 }}>
            {t('game.share.gate')}
          </Txt>
        </View>
        <Field label={t('game.share.question', { a: question.a, b: question.b }) as string} value={answer} onChangeText={setAnswer} maxLength={3} digits />
        {wrong ? (
          <Txt variant="label" tint={color.stopDeep} testID="share-gate-wrong">
            {t('game.share.gateWrong')}
          </Txt>
        ) : null}
        <Button
          label={t('game.share.enter')}
          tone="go"
          onPress={() => {
            // Arabic keyboards may type Arabic digits.
            const typed = answer.trim().replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
            const ok = Number(typed) === question.answer;
            setWrong(!ok);
            if (ok) {
              openedAt = Date.now();
              setOpen(true);
            }
          }}
          testID="share-gate-ok"
        />
      </Chunky>
    </Screen>
  );
}
