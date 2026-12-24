import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button, Chunky, color, space, Txt } from '@/design';
import { useT } from '@/i18n';

import { click, nope } from '../sound';
import { speak } from '../speak';
import type { Round } from '../types';
import { sharedScale, VisualView } from './VisualView';

export interface ChoiceGameProps {
  rounds: Round[];
  /** Read each question aloud as it appears (for the listening games). A child who cannot read yet can always tap "Hear it". */
  aloud?: boolean;
  onDone: (mistakes: number) => void;
}

/** One question at a time, big picture answers, no penalty screen: a wrong pick just fades. */
export function ChoiceGame({ rounds, aloud, onDone }: ChoiceGameProps) {
  const { t, language } = useT();
  const [index, setIndex] = useState(0);
  const [tried, setTried] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const round = rounds[index];
  // Memory rounds: the picture shows for a moment, then hides, and only then the choices appear.
  const [looking, setLooking] = useState(Boolean(rounds[0]?.hideMs));
  useEffect(() => {
    if (!round.hideMs) return setLooking(false);
    setLooking(true);
    const timer = setTimeout(() => setLooking(false), round.hideMs);
    return () => clearTimeout(timer);
  }, [index, round.hideMs]);

  const params: Record<string, string | number> = { ...(round.say.params ?? {}) };
  for (const key of round.colorParams ?? []) params[key] = t(`game.colors.${params[key]}`);
  const question = (looking ? t('game.lookWell') : t(round.say.key, params)) as string;

  useEffect(() => {
    if (aloud) speak(question, language);
  }, [aloud, question, language]);

  const scaleBox = sharedScale(round.options.flatMap((o) => (o.type === 'bricks' ? [o.bricks] : [])));

  const choose = (i: number) => {
    if (solved || tried.includes(i)) return;
    if (i !== round.answer) {
      nope();
      setTried([...tried, i]);
      setMistakes(mistakes + 1);
      return;
    }
    click();
    setSolved(true);
    setTimeout(() => {
      if (index + 1 >= rounds.length) {
        onDone(mistakes);
        return;
      }
      setIndex(index + 1);
      setTried([]);
      setSolved(false);
    }, 750);
  };

  return (
    <View style={{ gap: space.lg, flexGrow: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.sm, direction: 'ltr' }}>
        {rounds.map((_, i) => (
          <View
            key={i}
            style={{
              width: 18,
              height: 18,
              borderRadius: 9,
              backgroundColor: i < index || (i === index && solved) ? color.go : i === index ? color.ink : color.quietDeep,
            }}
          />
        ))}
      </View>

      <View style={{ alignItems: 'center', gap: space.sm }}>
        <Txt variant="title" center testID="question">
          {question}
        </Txt>
        <Button label={t('game.hear')} icon="speaker" tone="card" center onPress={() => speak(question, language)} testID="hear" />
      </View>

      {round.show && (!round.hideMs || looking) ? (
        <Chunky tone="card" style={{ alignSelf: 'center', width: '100%', maxWidth: 560 }} faceStyle={{ padding: space.md }}>
          <VisualView visual={round.show} height={150} />
        </Chunky>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.md, direction: 'ltr' }}>
        {(looking ? [] : round.options).map((option, i) => {
          const right = solved && i === round.answer;
          const wrong = tried.includes(i);
          return (
            <Chunky
              key={`${index}-${i}`}
              tone={right ? 'go' : wrong ? 'quiet' : 'card'}
              depth="lg"
              onPress={() => choose(i)}
              accessibilityLabel={`${i + 1}`}
              testID={i === round.answer ? 'option-right' : 'option-wrong'}
              style={{ width: 172, opacity: wrong ? 0.45 : 1 }}
              faceStyle={{ padding: space.sm, justifyContent: 'center' }}>
              <VisualView visual={option} height={130} scaleBox={scaleBox} />
            </Chunky>
          );
        })}
      </View>
    </View>
  );
}
