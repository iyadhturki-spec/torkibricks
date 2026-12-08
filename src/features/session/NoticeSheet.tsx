import { useState } from 'react';
import { View } from 'react-native';

import { Brickling, Chunky, color, Sheet, space, Toggle, tone, Txt, type ToneName } from '@/design';
import { DOMAINS, OBSERVATION_CODES } from '@/domain/observations';
import { PROMPT_LEVELS, type Domain, type Learner, type PromptLevel, type Role } from '@/domain/types';
import { useT } from '@/i18n';
import { useApp } from '@/state';

const DOMAIN_TONE: Record<Domain, ToneName> = {
  communication: 'sky',
  collaboration: 'go',
  regulation: 'grape',
  visuospatial: 'warn',
  executive: 'stop',
};

/**
 * One-tap observation logging: pick what you saw, then how much help it took. Two taps,
 * so the facilitator can keep watching the group.
 */
export function NoticeSheet({
  learner,
  role,
  locked,
  onLock,
  onClose,
  onLogged,
}: {
  learner: Learner | null;
  role?: Role;
  locked?: boolean;
  onLock?: (lock: boolean) => void;
  onClose: () => void;
  onLogged: (learner: Learner) => void;
}) {
  const { t } = useT();
  const logObservation = useApp((s) => s.logObservation);
  const [picked, setPicked] = useState<{ code: string; domain: Domain } | null>(null);

  function close() {
    setPicked(null);
    onClose();
  }

  function log(prompt: PromptLevel) {
    if (!learner || !picked) return;
    logObservation({ learnerId: learner.id, code: picked.code, domain: picked.domain, prompt });
    setPicked(null);
    onLogged(learner);
  }

  return (
    <Sheet visible={learner !== null} title={learner ? (picked ? t('session.noticeHow') : t('session.noticeTitle', { name: learner.nickname })) : ''} onClose={close}>
      {learner && !picked ? (
        <View style={{ gap: space.md }}>
          <View style={{ alignItems: 'center' }}>
            <Brickling tint={learner.avatar} size={64} />
          </View>
          {DOMAINS.map((domain) => {
            const tn = tone[DOMAIN_TONE[domain]];
            return (
              <View key={domain} style={{ gap: 6 }}>
                <Txt variant="label" tint={tn.deep}>
                  {t(`domains.${domain}`)}
                </Txt>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                  {OBSERVATION_CODES.filter((c) => c.domain === domain).map((c) => (
                    <Chunky
                      key={c.code}
                      tone="card"
                      depth="sm"
                      round="md"
                      onPress={() => setPicked(c)}
                      testID={`code-${c.code}`}
                      faceStyle={{ paddingHorizontal: space.md, minHeight: 44, justifyContent: 'center', borderStartWidth: 6, borderStartColor: tn.face }}>
                      <Txt variant="bodyBold">{t(`observe.${c.code}`)}</Txt>
                    </Chunky>
                  ))}
                </View>
              </View>
            );
          })}
          {role && onLock ? <Toggle label={t('session.lockRole')} value={Boolean(locked)} onChange={onLock} /> : null}
        </View>
      ) : null}
      {learner && picked ? (
        <View style={{ gap: space.sm }}>
          <Txt tint={color.inkSoft}>{t(`observe.${picked.code}`)}</Txt>
          {PROMPT_LEVELS.map((p, i) => (
            <Chunky
              key={p}
              tone={i === 0 ? 'go' : 'card'}
              depth="sm"
              round="md"
              onPress={() => log(p)}
              testID={`prompt-${p}`}
              faceStyle={{ paddingHorizontal: space.lg, minHeight: 52, justifyContent: 'center' }}>
              <Txt variant="bodyBold" tint={i === 0 ? color.white : color.ink}>
                {t(`prompts.${p}`)}
              </Txt>
            </Chunky>
          ))}
        </View>
      ) : null}
    </Sheet>
  );
}
