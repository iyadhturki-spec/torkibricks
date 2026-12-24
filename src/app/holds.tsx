import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { hasStuds, heightOf, type PieceKind } from '@/domain/challenges';
import { brick as brickColors, Button, Chunky, color, Header, Screen, space, Torki, Txt } from '@/design';
import { click, nope, unclick } from '@/game/sound';
import { speak } from '@/game/speak';
import { useT } from '@/i18n';

/** The pieces the child can put underneath: two with studs, two that are smooth on top. */
export const UNDER: PieceKind[] = ['brick', 'plate', 'tile', 'slope'];

const STUD = 50; // one stud wide, in picture units
const PLATE_H = 20; // one plate high
const LEFT = 50;
const FLOOR = 250;
const WIDE = 4;

/** A piece seen from the side, cut open so the tubes underneath show. */
function Cut({ kind, bottom, x, tint, open }: { kind: PieceKind; bottom: number; x: number; tint: keyof typeof brickColors; open?: boolean }) {
  const c = brickColors[tint];
  const h = heightOf({ kind }) * PLATE_H;
  const top = bottom - h;
  const w = WIDE * STUD;
  return (
    <>
      {kind === 'slope' ? (
        <Path d={`M ${x} ${bottom} L ${x} ${top} L ${x + STUD} ${top} L ${x + w} ${bottom - PLATE_H} L ${x + w} ${bottom} Z`} fill={c.side} stroke={c.dark} strokeWidth={3} strokeLinejoin="round" />
      ) : (
        <Rect x={x} y={top} width={w} height={h} rx={5} fill={c.side} stroke={c.dark} strokeWidth={3} />
      )}
      {hasStuds({ kind })
        ? Array.from({ length: WIDE }, (_, i) => <Rect key={i} x={x + i * STUD + 12} y={top - 11} width={STUD - 24} height={12} rx={3} fill={c.stud} stroke={c.dark} strokeWidth={3} />)
        : null}
      {open ? (
        <>
          {/* The hollow underside: thin walls and three tubes. The studs of the piece below fit in the gaps between them. */}
          <Rect x={x + 9} y={bottom - 16} width={w - 18} height={16} fill={color.card} />
          {Array.from({ length: WIDE - 1 }, (_, i) => (
            <Rect key={i} x={x + (i + 1) * STUD - 9} y={bottom - 16} width={18} height={16} fill={c.dark} />
          ))}
        </>
      ) : null}
    </>
  );
}

/** A short lesson: why a brick stays on a brick or a plate, and slides off a tile or a slope. */
export default function Holds() {
  const { t, language } = useT();
  const [under, setUnder] = useState<PieceKind>('brick');
  const [down, setDown] = useState(false);
  const grips = hasStuds({ kind: under });
  const top = FLOOR - heightOf({ kind: under }) * PLATE_H;
  const said = `${t('game.holds.title')}. ${t('game.holds.body')}`;

  const press = () => {
    if (down) {
      unclick();
      setDown(false);
      return;
    }
    if (grips) click();
    else nope();
    setDown(true);
  };

  return (
    <Screen header={<Header title={t('game.holds.title') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/world'))} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Torki size={84} pose="point" />
        <View style={{ flex: 1, gap: space.sm }}>
          <Txt variant="bodyBold">{t('game.holds.body')}</Txt>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button label={t('game.hear')} icon="speaker" tone="card" onPress={() => speak(said, language)} testID="holds-hear" />
          </View>
        </View>
      </View>

      <Txt tint={color.inkSoft}>{t('game.holds.pick')}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center' }}>
        {UNDER.map((k) => (
          <Chunky
            key={k}
            tone={under === k ? 'ink' : 'card'}
            onPress={() => {
              setUnder(k);
              setDown(false);
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: under === k }}
            testID={`holds-under-${k}`}
            faceStyle={{ paddingVertical: 10, paddingHorizontal: 16, minHeight: 48, justifyContent: 'center' }}>
            <Txt variant="label" tint={under === k ? color.white : color.ink}>
              {t(`game.b3d.kinds.${k}`)}
            </Txt>
          </Chunky>
        ))}
      </View>

      {/* A picture of real things, so it is never mirrored for Arabic. */}
      <View style={{ direction: 'ltr', alignSelf: 'center', width: '100%', maxWidth: 420 }}>
        <Svg viewBox="0 0 300 270" width="100%" style={{ aspectRatio: 300 / 270 }}>
          <Rect x={10} y={FLOOR} width={280} height={10} rx={5} fill={color.line} />
          {/* Pressed onto studs the brick sits tight. On a smooth top it rests a little to the side: it can slide. */}
          <Cut kind="brick" bottom={down ? top : top - 50} x={down && !grips ? LEFT + 34 : LEFT} tint={down && !grips ? 'orange' : 'yellow'} open />
          {/* Drawn last, so its studs show inside the hollow brick above. */}
          <Cut kind={under} bottom={FLOOR} x={LEFT} tint="blue" />
          {down && !grips ? <Path d={`M ${LEFT + 208} ${top - 76} l 26 0 m -9 -8 l 9 8 l -9 8`} stroke={color.ink} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
        </Svg>
      </View>

      <Button label={t(down ? 'game.holds.lift' : 'game.holds.press')} tone={down ? 'card' : 'go'} onPress={press} testID="holds-press" />
      {down ? (
        <Txt variant="heading" center tint={grips ? color.goDeep : color.ink} testID={grips ? 'holds-grip' : 'holds-slip'}>
          {t(grips ? 'game.holds.grip' : 'game.holds.slip')}
        </Txt>
      ) : null}

      <Txt variant="display" accessibilityRole="header">
        {t('game.holds.platesTitle')}
      </Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ direction: 'ltr', width: 170 }}>
          <Svg viewBox="0 0 170 90" width="100%" style={{ aspectRatio: 170 / 90 }}>
            {[0, 1, 2].map((i) => (
              <Rect key={i} x={8} y={66 - i * 20} width={66} height={20} rx={4} fill={brickColors.green.side} stroke={brickColors.green.dark} strokeWidth={3} />
            ))}
            <Rect x={96} y={26} width={66} height={60} rx={4} fill={brickColors.red.side} stroke={brickColors.red.dark} strokeWidth={3} />
            {[0, 1].map((i) => (
              <Rect key={i} x={16 + i * 33} y={17} width={18} height={10} rx={3} fill={brickColors.green.stud} stroke={brickColors.green.dark} strokeWidth={3} />
            ))}
            {[0, 1].map((i) => (
              <Rect key={i} x={104 + i * 33} y={17} width={18} height={10} rx={3} fill={brickColors.red.stud} stroke={brickColors.red.dark} strokeWidth={3} />
            ))}
          </Svg>
        </View>
        <Txt style={{ flex: 1 }}>{t('game.holds.plates')}</Txt>
      </View>
    </Screen>
  );
}
