import { router, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { storage } from '@/data/storage';
import { brick as brickColors, Button, color, Header, Screen, space, Txt } from '@/design';
import { colorOfLetter, floating, LETTERS, MINE, MINE_KEY, MINE_ROWS, pictureFromRows, trimRows } from '@/game/pictures';
import { COLS } from '@/game/rain';
import { click, unclick } from '@/game/sound';
import { useT } from '@/i18n';

const EMPTY = Array.from({ length: MINE_ROWS }, () => '.'.repeat(COLS));

/** Draw your own picture on a grid of studs, then play it in Brick Rain. */
export default function MakePicture() {
  const { t } = useT();
  const { width } = useWindowDimensions();
  const cell = Math.floor(Math.min((Math.min(width, 520) - 56) / COLS, 52));
  const [rows, setRows] = useState<string[]>(EMPTY);
  const [letter, setLetter] = useState('R');

  useEffect(() => {
    storage
      .get(MINE_KEY)
      .then((raw) => {
        const saved = raw ? (JSON.parse(raw) as string[]) : null;
        if (saved && saved.length === MINE_ROWS && saved.every((r) => r.length === COLS)) setRows(saved);
      })
      .catch(() => undefined);
  }, []);

  const save = (next: string[]) => {
    setRows(next);
    void storage.set(MINE_KEY, JSON.stringify(next));
  };

  const paint = (r: number, c: number) => {
    const erase = rows[r][c] === letter;
    (erase ? unclick : click)();
    save(rows.map((row, i) => (i === r ? row.slice(0, c) + (erase ? '.' : letter) + row.slice(c + 1) : row)));
  };

  const trimmed = useMemo(() => trimRows(rows), [rows]);
  const picture = useMemo(() => (trimmed.length ? pictureFromRows(MINE, 2, trimmed) : null), [trimmed]);
  const loose = useMemo(() => (picture ? floating(picture) : []), [picture]);
  const offset = rows.findIndex((r) => r !== '.'.repeat(COLS));
  const isLoose = (r: number, c: number) =>
    loose.some((s) => trimmed.length - 1 - s.y === r - offset && s.x <= c && c < s.x + s.w);

  return (
    <Screen header={<Header title={t('game.pictures.make') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/pictures' as Href))} />} contentStyle={{ alignItems: 'center', gap: space.md }}>
      <Txt center tint={color.inkSoft}>
        {t('game.pictures.makeHint')}
      </Txt>

      <View style={{ padding: 6, borderRadius: 22, backgroundColor: '#DCEEFB', borderWidth: 3, borderColor: '#BCDDF5', direction: 'ltr' }}>
        {rows.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row' }}>
            {row.split('').map((ch, c) => {
              const tint = colorOfLetter(ch);
              const bad = tint && isLoose(r, c);
              return (
                <Pressable key={c} onPress={() => paint(r, c)} testID={`make-${r}-${c}`} accessibilityLabel={`${r + 1}, ${c + 1}`} style={{ width: cell, height: cell, padding: 2 }}>
                  <View
                    style={{
                      flex: 1,
                      borderRadius: cell * 0.22,
                      backgroundColor: tint ? brickColors[tint].top : 'rgba(255,255,255,0.6)',
                      borderBottomWidth: tint ? 4 : 0,
                      borderBottomColor: tint ? brickColors[tint].side : 'transparent',
                      borderWidth: bad ? 3 : 0,
                      borderColor: color.stopDeep,
                      borderStyle: bad ? 'dashed' : 'solid',
                      opacity: bad ? 0.6 : 1,
                    }}
                  />
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center', direction: 'ltr' }}>
        {LETTERS.map((l) => {
          const tint = colorOfLetter(l)!;
          return (
            <Pressable
              key={l}
              onPress={() => setLetter(l)}
              testID={`make-color-${tint}`}
              accessibilityLabel={t(`game.colors.${tint}`) as string}
              accessibilityState={{ selected: l === letter }}
              style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: brickColors[tint].top, borderWidth: l === letter ? 5 : 2, borderColor: l === letter ? color.ink : brickColors[tint].side }}
            />
          );
        })}
      </View>

      {loose.length ? (
        <Txt center tint={color.stopDeep} testID="make-loose">
          {t('game.pictures.loose')}
        </Txt>
      ) : null}

      <View style={{ flexDirection: 'row', gap: space.md, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Button label={t('game.b3d.clear')} icon="trash" tone="quiet" onPress={() => save(EMPTY)} testID="make-clear" />
        <Button label={t('game.rain.play')} icon="play" size="lg" disabled={!picture || loose.length > 0} onPress={() => router.push(`/picture/${MINE}` as Href)} testID="make-play" />
      </View>
    </Screen>
  );
}
