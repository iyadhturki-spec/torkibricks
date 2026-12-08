import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { brick as brickColors, BrickView, Button, Card, Chunky, color, Header, LEARNER_TARGET, Screen, space, Txt, type BrickColor } from '@/design';
import { useT } from '@/i18n';

const COLORS: BrickColor[] = ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'white', 'black', 'brown'];
const SIZES: [number, number][] = [
  [1, 1],
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 2],
  [2, 3],
  [2, 4],
  [2, 6],
];
const POSITIONS = ['onTop', 'under', 'nextTo', 'inFront', 'behind', 'left', 'right', 'between'] as const;
const QUESTIONS = ['which', 'likeThis', 'showMe', 'again', 'finished', 'help'] as const;
type Position = (typeof POSITIONS)[number];

/**
 * Little diagrams for position words: the coloured block is "this brick", the grey one is
 * the brick it relates to. Left and right are real directions on the table, so these
 * pictures are never mirrored for right-to-left languages.
 */
function PositionArt({ position }: { position: Position }) {
  const ref = color.quietDeep;
  const me = color.sky;
  const R = (x: number, y: number, w: number, h: number, fill: string, key?: string) => <Rect key={key} x={x} y={y} width={w} height={h} rx={4} fill={fill} />;
  const shapes = {
    onTop: [R(10, 26, 28, 14, ref, 'a'), R(14, 10, 20, 14, me, 'b')],
    under: [R(10, 8, 28, 14, ref, 'a'), R(14, 24, 20, 14, me, 'b')],
    nextTo: [R(6, 18, 17, 14, ref, 'a'), R(25, 18, 17, 14, me, 'b')],
    inFront: [R(8, 8, 24, 16, ref, 'a'), R(16, 20, 24, 18, me, 'b')],
    behind: [R(8, 8, 24, 16, me, 'a'), R(16, 20, 24, 18, ref, 'b')],
    left: [R(6, 18, 15, 14, me, 'a'), R(26, 18, 16, 14, ref, 'b')],
    right: [R(6, 18, 16, 14, ref, 'a'), R(27, 18, 15, 14, me, 'b')],
    between: [R(3, 18, 12, 14, ref, 'a'), R(18, 18, 12, 14, me, 'b'), R(33, 18, 12, 14, ref, 'c')],
  } satisfies Record<Position, unknown>;
  return (
    <Svg width={48} height={48} viewBox="0 0 48 48">
      {shapes[position]}
    </Svg>
  );
}

export default function Board() {
  const { t, rtl } = useT();
  const [tint, setTint] = useState<BrickColor | null>(null);
  const [size, setSize] = useState<[number, number] | null>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const [question, setQuestion] = useState<(typeof QUESTIONS)[number] | null>(null);

  const sizeText = size ? `${size[0]}x${size[1]}` : null;
  const colorText = tint ? t(`board.colors.${tint}`) : null;
  // English: "red 2x4 brick on top of". Arabic puts the noun first: "مكعب أحمر 2x4 فوق".
  const words = (rtl ? [tint || size ? t('board.brickWord') : null, colorText, sizeText] : [colorText, sizeText, tint || size ? t('board.brickWord') : null])
    .concat(position ? [t(`board.positions.${position}`)] : [])
    .filter(Boolean) as string[];
  const sentence = question ? t(`board.questions.${question}`) : words.join(' ');

  const pickDescribe = (fn: () => void) => {
    setQuestion(null);
    fn();
  };

  return (
    <Screen header={<Header title={t('board.title')} />}>
      {/* The sentence strip */}
      <Chunky tone="ink" depth="lg" round="xl" faceStyle={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 124 }}>
        <View style={{ width: 120, height: 92, backgroundColor: color.paper, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}>
          {tint || size ? (
            <BrickView items={[{ brick: { id: 'b', x: 0, y: 0, z: 0, w: size?.[1] ?? 2, d: size?.[0] ?? 2, color: tint ?? 'white' }, isNew: false }]} width={108} height={80} />
          ) : null}
        </View>
        <Txt variant="title" tint={sentence ? color.white : color.inkFaint} style={{ flex: 1 }} accessibilityLiveRegion="polite" testID="board-sentence">
          {sentence || t('board.empty')}
        </Txt>
      </Chunky>

      <Card>
        <Txt variant="label" tint={color.inkSoft}>
          {t('board.colour')}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {COLORS.map((c) => {
            const on = tint === c;
            return (
              <Chunky
                key={c}
                tone="card"
                depth="sm"
                round="md"
                onPress={() => pickDescribe(() => setTint(on ? null : c))}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={t(`board.colors.${c}`)}
                testID={`color-${c}`}
                style={{ flexGrow: 1, flexBasis: 92, maxWidth: 140 }}
                faceStyle={{ alignItems: 'center', padding: space.sm, gap: 4, minHeight: LEARNER_TARGET + 20, borderWidth: 3, borderColor: on ? color.ink : 'transparent' }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: brickColors[c].top, borderBottomWidth: 5, borderBottomColor: brickColors[c].dark, borderWidth: c === 'white' ? 1.5 : 0, borderColor: color.quietDeep }} />
                <Txt variant="label">{t(`board.colors.${c}`)}</Txt>
              </Chunky>
            );
          })}
        </View>
      </Card>

      <Card>
        <Txt variant="label" tint={color.inkSoft}>
          {t('board.size')}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {SIZES.map((s) => {
            const on = size?.[0] === s[0] && size?.[1] === s[1];
            return (
              <Chunky
                key={s.join('x')}
                tone="card"
                depth="sm"
                round="md"
                onPress={() => pickDescribe(() => setSize(on ? null : s))}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={s.join('x')}
                testID={`size-${s.join('x')}`}
                style={{ flexGrow: 1, flexBasis: 100, maxWidth: 150 }}
                faceStyle={{ alignItems: 'center', padding: space.sm, minHeight: LEARNER_TARGET + 28, borderWidth: 3, borderColor: on ? color.ink : 'transparent' }}>
                <BrickView items={[{ brick: { id: 's', x: 0, y: 0, z: 0, w: s[1], d: s[0], color: tint ?? 'yellow' }, isNew: false }]} width={84} height={52} />
                <Txt variant="bodyBold" style={{ direction: 'ltr' }}>
                  {s.join('x')}
                </Txt>
              </Chunky>
            );
          })}
        </View>
      </Card>

      <Card>
        <Txt variant="label" tint={color.inkSoft}>
          {t('board.where')}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {POSITIONS.map((p) => {
            const on = position === p;
            return (
              <Chunky
                key={p}
                tone="card"
                depth="sm"
                round="md"
                onPress={() => pickDescribe(() => setPosition(on ? null : p))}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={t(`board.positions.${p}`)}
                testID={`pos-${p}`}
                style={{ flexGrow: 1, flexBasis: 120, maxWidth: 180 }}
                faceStyle={{ alignItems: 'center', padding: space.sm, minHeight: LEARNER_TARGET + 28, borderWidth: 3, borderColor: on ? color.ink : 'transparent' }}>
                <PositionArt position={p} />
                <Txt variant="label" center>
                  {t(`board.positions.${p}`)}
                </Txt>
              </Chunky>
            );
          })}
        </View>
      </Card>

      <Card>
        <Txt variant="label" tint={color.inkSoft}>
          {t('board.ask')}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {QUESTIONS.map((q) => (
            <Chunky
              key={q}
              tone={question === q ? 'grape' : 'card'}
              depth="sm"
              round="md"
              onPress={() => setQuestion(question === q ? null : q)}
              testID={`ask-${q}`}
              style={{ flexGrow: 1, flexBasis: 150 }}
              faceStyle={{ alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md, minHeight: LEARNER_TARGET }}>
              <Txt variant="bodyBold" center tint={question === q ? color.white : color.ink}>
                {t(`board.questions.${q}`)}
              </Txt>
            </Chunky>
          ))}
        </View>
      </Card>

      <Button
        label={t('board.clear')}
        icon="undo"
        tone="quiet"
        onPress={() => {
          setTint(null);
          setSize(null);
          setPosition(null);
          setQuestion(null);
        }}
        testID="board-clear"
      />
    </Screen>
  );
}
