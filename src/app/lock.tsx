import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { brick, Chunky, color, Header, Icon, LEARNER_TARGET, Screen, space, Txt } from '@/design';
import { checkPin, hasPin, PIN_LENGTH, setPin } from '@/data/pin';
import { useT } from '@/i18n';
import { secure, useApp } from '@/state';

type Stage = 'loading' | 'create' | 'confirm' | 'enter';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];
const STUD_TINTS = [brick.blue, brick.yellow, brick.red, brick.green];

export default function Lock() {
  const { t } = useT();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const changing = mode === 'change';
  const setUnlocked = useApp((s) => s.setUnlocked);
  const unlocked = useApp((s) => s.unlocked);
  const [stage, setStage] = useState<Stage>('loading');
  const [first, setFirst] = useState('');
  const [entry, setEntry] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void hasPin(secure).then((exists) => {
      if (alive) setStage(exists && !(changing && unlocked) ? 'enter' : 'create');
    });
    return () => {
      alive = false;
    };
  }, [changing, unlocked]);

  async function complete(pin: string) {
    if (stage === 'create') {
      setFirst(pin);
      setEntry('');
      setStage('confirm');
      return;
    }
    if (stage === 'confirm') {
      if (pin !== first) {
        setError(t('lock.mismatch'));
        setEntry('');
        setFirst('');
        setStage('create');
        return;
      }
      await setPin(secure, pin);
      setUnlocked(true);
      router.replace(changing ? '/settings' : '/home');
      return;
    }
    if (await checkPin(secure, pin)) {
      setUnlocked(true);
      router.replace('/home');
    } else {
      setError(t('lock.wrong'));
      setEntry('');
    }
  }

  function press(key: string) {
    if (stage === 'loading') return;
    setError(null);
    if (key === 'del') {
      setEntry((e) => e.slice(0, -1));
      return;
    }
    const next = (entry + key).slice(0, PIN_LENGTH);
    setEntry(next);
    if (next.length === PIN_LENGTH) void complete(next);
  }

  const title =
    stage === 'create' ? t('lock.createTitle') : stage === 'confirm' ? t('lock.confirmTitle') : t('lock.enterTitle');
  const hint = stage === 'create' ? t('lock.createHint') : stage === 'enter' ? t('lock.enterHint') : ' ';

  return (
    <Screen header={<Header onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />} contentStyle={{ alignItems: 'center', gap: space.xl }}>
      <View style={{ alignItems: 'center', gap: space.xs }}>
        <Txt variant="title" center accessibilityRole="header">
          {title}
        </Txt>
        <Txt center tint={error ? color.stopDeep : color.inkSoft} accessibilityLiveRegion="polite">
          {error ?? hint}
        </Txt>
      </View>

      {/* The PIN shows as four studs that fill in with colour. */}
      <View style={{ flexDirection: 'row', gap: space.lg, direction: 'ltr' }} accessibilityLabel={`${entry.length} / ${PIN_LENGTH}`}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => {
          const filled = i < entry.length;
          const c = STUD_TINTS[i];
          return (
            <View
              key={i}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: filled ? c.top : color.paperDeep,
                borderBottomWidth: 6,
                borderBottomColor: filled ? c.dark : color.quietDeep,
              }}
            />
          );
        })}
      </View>

      <View style={{ width: '100%', maxWidth: 340, flexDirection: 'row', flexWrap: 'wrap', gap: space.md, justifyContent: 'center', direction: 'ltr' }}>
        {KEYS.map((key, i) =>
          key === '' ? (
            <View key={i} style={{ width: 96, height: LEARNER_TARGET + 6 }} />
          ) : (
            <Chunky
              key={i}
              tone={key === 'del' ? 'quiet' : 'card'}
              onPress={() => press(key)}
              accessibilityLabel={key === 'del' ? t('common.delete') : key}
              testID={`key-${key}`}
              style={{ width: 96, height: LEARNER_TARGET + 6 }}
              faceStyle={{ alignItems: 'center', justifyContent: 'center' }}>
              {key === 'del' ? <Icon name="back" /> : <Txt variant="title">{key}</Txt>}
            </Chunky>
          ),
        )}
      </View>
    </Screen>
  );
}
