import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, Pressable, useWindowDimensions, View } from 'react-native';

import { storage } from '@/data/storage';
import { Button, Torki, Chunky, color, Header, Screen, space, Txt } from '@/design';
import { COLS, drop, fall, landingRow, ROWS, slide, start, stepMs, turn, type Rain } from '@/game/rain';
import { hurray } from '@/game/hurray';
import { click } from '@/game/sound';
import { Glyph, Slice } from '@/game/ui/RainBits';
import { useT } from '@/i18n';

const BEST = 'rain.best';

export default function BrickRain() {
  const { t } = useT();
  const { width, height } = useWindowDimensions();
  const cell = Math.floor(Math.min((Math.min(width, 520) - 48) / COLS, (height - 330) / ROWS, 46));
  const [state, setState] = useState<Rain>(() => start(Date.now() % 100000));
  const [best, setBest] = useState(0);
  const [sum, setSum] = useState<number[] | null>(null);
  const seen = useRef({ piece: state.piece?.id ?? 0, layers: 0 });

  useEffect(() => {
    storage.get(BEST).then((raw) => setBest(Number(raw) || 0)).catch(() => undefined);
  }, []);

  // Gravity.
  useEffect(() => {
    if (state.over) return;
    const id = setInterval(() => setState((s) => fall(s)), stepMs(state.layers));
    return () => clearInterval(id);
  }, [state.over, state.layers]);

  // Sounds and the sum banner follow what the rules report.
  useEffect(() => {
    const id = state.piece?.id ?? seen.current.piece;
    if (state.layers > seen.current.layers) {
      hurray();
      setSum(state.lastSum);
      const hide = setTimeout(() => setSum(null), 2200);
      seen.current = { piece: id, layers: state.layers };
      if (state.layers > best) {
        setBest(state.layers);
        void storage.set(BEST, String(state.layers));
      }
      return () => clearTimeout(hide);
    }
    if (id !== seen.current.piece) click();
    seen.current = { piece: id, layers: state.layers };
  }, [state, best]);

  const act = useMemo(
    () => ({
      left: () => setState((s) => slide(s, -1)),
      right: () => setState((s) => slide(s, 1)),
      turn: () => setState((s) => turn(s)),
      drop: () => setState((s) => drop(s)),
    }),
    [],
  );

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') act.left();
      else if (e.key === 'ArrowRight') act.right();
      else if (e.key === 'ArrowUp') act.turn();
      else if (e.key === 'ArrowDown' || e.key === ' ') act.drop();
      else return;
      e.preventDefault();
    };
    globalThis.addEventListener('keydown', onKey);
    return () => globalThis.removeEventListener('keydown', onKey);
  }, [act]);

  // Finger on the wall: slide sideways to move, flick down to drop, tap to turn.
  const moved = useRef(0);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          moved.current = 0;
        },
        onPanResponderMove: (_, g) => {
          const steps = Math.trunc(g.dx / cell) - moved.current;
          if (steps !== 0) {
            moved.current += steps;
            setState((s) => {
              let next = s;
              for (let i = 0; i < Math.abs(steps); i++) next = slide(next, Math.sign(steps));
              return next;
            });
          }
        },
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8) act.turn();
          else if (g.dy > cell * 2 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5) act.drop();
        },
      }),
    [cell, act],
  );

  const p = state.piece;
  const land = landingRow(state);
  const restart = () => {
    seen.current = { piece: 0, layers: 0 };
    setSum(null);
    setState(start(Date.now() % 100000));
  };

  const control = (label: string, d: string, onPress: () => void, testID: string, wide = false) => (
    <Chunky tone="card" depth="lg" onPress={onPress} accessibilityLabel={label} testID={testID} style={{ width: wide ? 96 : 72 }} faceStyle={{ height: 64, alignItems: 'center', justifyContent: 'center' }}>
      <Glyph d={d} />
    </Chunky>
  );

  return (
    <Screen scroll={false} header={<Header title={t('game.rain.title') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />} contentStyle={{ alignItems: 'center', gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'stretch', direction: 'ltr' }}>
        <Chunky tone="card" faceStyle={{ paddingVertical: space.sm, paddingHorizontal: space.lg, alignItems: 'center' }}>
          <Txt variant="label" tint={color.inkSoft}>
            {t('game.rain.layers')}
          </Txt>
          <Txt variant="title" testID="rain-layers">
            {state.layers}
          </Txt>
        </Chunky>
        <Chunky tone="card" faceStyle={{ paddingVertical: space.sm, paddingHorizontal: space.lg, alignItems: 'center' }}>
          <Txt variant="label" tint={color.inkSoft}>
            {t('game.rain.best')}
          </Txt>
          <Txt variant="title">{best}</Txt>
        </Chunky>
        <Chunky tone="card" faceStyle={{ paddingVertical: space.sm, paddingHorizontal: space.lg, alignItems: 'center', minWidth: 120 }}>
          <Txt variant="label" tint={color.inkSoft}>
            {t('game.rain.next')}
          </Txt>
          <View style={{ flexDirection: 'row', height: 40, alignItems: 'flex-end' }}>
            {Array.from({ length: state.next.length }, (_, i) => (
              <Slice key={i} size={22} tint={state.next.color} joinLeft={i > 0} joinRight={i < state.next.length - 1} stud />
            ))}
          </View>
        </Chunky>
      </View>

      <View
        {...pan.panHandlers}
        testID="rain-wall"
        style={{
          width: cell * COLS + 12,
          height: cell * ROWS + 12,
          padding: 6,
          borderRadius: 22,
          backgroundColor: '#DCEEFB',
          borderWidth: 3,
          borderColor: '#BCDDF5',
          direction: 'ltr',
          overflow: 'hidden',
        }}>
        <View style={{ flex: 1 }}>
          {state.grid.map((row, r) =>
            row.map((c, i) =>
              c ? (
                <View key={`${r}-${i}`} style={{ position: 'absolute', left: i * cell, top: (ROWS - 1 - r) * cell }}>
                  <Slice
                    size={cell}
                    tint={c.color}
                    joinLeft={i > 0 && row[i - 1]?.brick === c.brick}
                    joinRight={i < COLS - 1 && row[i + 1]?.brick === c.brick}
                    stud={r === ROWS - 1 || !state.grid[r + 1][i]}
                  />
                </View>
              ) : null,
            ),
          )}
          {p && land !== null && land !== p.y
            ? Array.from({ length: p.w * p.h }, (_, k) => {
                const i = k % p.w;
                const j = Math.floor(k / p.w);
                return (
                  <View key={`g${k}`} style={{ position: 'absolute', left: (p.x + i) * cell, top: (ROWS - 1 - (land + j)) * cell }}>
                    <Slice size={cell} tint={p.color} joinLeft={i > 0} joinRight={i < p.w - 1} stud={j === p.h - 1} ghost />
                  </View>
                );
              })
            : null}
          {p
            ? Array.from({ length: p.w * p.h }, (_, k) => {
                const i = k % p.w;
                const j = Math.floor(k / p.w);
                return (
                  <View key={`p${k}`} style={{ position: 'absolute', left: (p.x + i) * cell, top: (ROWS - 1 - (p.y + j)) * cell }}>
                    <Slice size={cell} tint={p.color} joinLeft={i > 0} joinRight={i < p.w - 1} stud={j === p.h - 1} />
                  </View>
                );
              })
            : null}
        </View>

        {sum ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: '38%', alignItems: 'center' }}>
            <View style={{ backgroundColor: color.ink, borderRadius: 18, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
              <Txt variant="heading" tint={color.white} style={{ writingDirection: 'ltr' }} testID="rain-sum">
                {sum.join(' + ')} = {COLS}
              </Txt>
            </View>
          </View>
        ) : null}

        {state.over ? (
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(255,247,232,0.94)', alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.lg }}>
            <Torki size={120} pose="thumb" />
            <Txt variant="title" center testID="rain-over">
              {t('game.rain.over')}
            </Txt>
            <Txt center tint={color.inkSoft}>
              {t('game.rain.built', { count: state.layers })}
            </Txt>
            <Button label={t('game.rain.again')} icon="undo" size="lg" center onPress={restart} testID="rain-again" />
          </View>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', gap: space.md, direction: 'ltr' }}>
        {control(t('game.rain.left') as string, 'M14.5 5 8 12l6.5 7', act.left, 'rain-left')}
        {control(t('game.rain.turn') as string, 'M5 12a7 7 0 1 1 2.2 5.1M5 18v-4.5h4.5', act.turn, 'rain-turn')}
        {control(t('game.rain.drop') as string, 'M12 4v13M6 12l6 6 6-6', act.drop, 'rain-drop', true)}
        {control(t('game.rain.right') as string, 'M9.5 5 16 12l-6.5 7', act.right, 'rain-right')}
      </View>
      <Txt variant="small" center tint={color.inkSoft}>
        {t('game.rain.hint')}
      </Txt>
    </Screen>
  );
}
