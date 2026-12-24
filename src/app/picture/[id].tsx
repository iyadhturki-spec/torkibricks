import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, useWindowDimensions, View } from 'react-native';

import { storage } from '@/data/storage';
import { Button, Torki, Chunky, color, Header, Screen, space, Txt } from '@/design';
import {
  dropPiece,
  fallPiece,
  getPicture,
  landingY,
  MINE,
  MINE_KEY,
  pictureFromRows,
  PICTURES,
  pictureStars,
  pictureStepMs,
  slidePiece,
  startPicture,
  trimRows,
  turnPiece,
  type Picture,
  type PictureGame,
} from '@/game/pictures';
import { useGame } from '@/game/progress';
import { COLS, ROWS } from '@/game/rain';
import { hurray } from '@/game/hurray';
import { click, nope } from '@/game/sound';
import { Glyph, PictureThumb, Slice } from '@/game/ui/RainBits';
import { Stars } from '@/game/ui/Stars';
import { useT } from '@/i18n';

export default function PictureRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [picture, setPicture] = useState<Picture | null | undefined>(() => (id === MINE ? undefined : (getPicture(id) ?? null)));

  useEffect(() => {
    if (id !== MINE) {
      setPicture(getPicture(id) ?? null);
      return;
    }
    storage
      .get(MINE_KEY)
      .then((raw) => {
        const rows = raw ? trimRows(JSON.parse(raw) as string[]) : [];
        setPicture(rows.length ? pictureFromRows(MINE, 2, rows) : null);
      })
      .catch(() => setPicture(null));
  }, [id]);

  useEffect(() => {
    if (picture === null) router.replace('/pictures' as Href);
  }, [picture]);

  return picture ? <PictureGameScreen key={picture.id} picture={picture} /> : null;
}

function PictureGameScreen({ picture }: { picture: Picture }) {
  const { t } = useT();
  const win = useGame((s) => s.win);
  const { width, height } = useWindowDimensions();
  const cell = Math.floor(Math.min((Math.min(width, 520) - 48) / COLS, (height - 350) / ROWS, 46));
  const [state, setState] = useState<PictureGame>(() => startPicture(picture));
  const [oops, setOops] = useState(false);
  const seen = useRef({ placed: 0, bounces: 0, done: false });
  const total = picture.slots.length;
  const own = picture.id === MINE;
  const name = own ? t('game.pictures.mine') : t(`game.pictures.names.${picture.id}`);

  useEffect(() => {
    if (state.done) return;
    const timer = setInterval(() => setState((s) => fallPiece(s)), pictureStepMs(picture.tier));
    return () => clearInterval(timer);
  }, [state.done, picture.tier]);

  // Sounds follow what the rules report.
  useEffect(() => {
    const was = seen.current;
    seen.current = { placed: state.placed.length, bounces: state.bounces, done: state.done };
    if (state.done && !was.done) {
      hurray();
      if (!own) win(`pic-${picture.id}`, pictureStars(state.mistakes));
      return;
    }
    if (state.placed.length > was.placed) click();
    if (state.bounces > was.bounces) {
      nope();
      setOops(true);
      const hide = setTimeout(() => setOops(false), 1400);
      return () => clearTimeout(hide);
    }
  }, [state, own, picture.id, win]);

  const act = useMemo(
    () => ({
      left: () => setState((s) => slidePiece(s, -1)),
      right: () => setState((s) => slidePiece(s, 1)),
      turn: () => setState((s) => turnPiece(s)),
      drop: () => setState((s) => dropPiece(s)),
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
              for (let i = 0; i < Math.abs(steps); i++) next = slidePiece(next, Math.sign(steps));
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
  const land = landingY(state);
  const next = PICTURES[PICTURES.findIndex((x) => x.id === picture.id) + 1];
  const restart = () => {
    seen.current = { placed: 0, bounces: 0, done: false };
    setState(startPicture(picture));
  };
  const top = (y: number) => (ROWS - 1 - y) * cell;

  const control = (label: string, d: string, onPress: () => void, testID: string, wide = false) => (
    <Chunky tone="card" depth="lg" onPress={onPress} accessibilityLabel={label} testID={testID} style={{ width: wide ? 96 : 72 }} faceStyle={{ height: 64, alignItems: 'center', justifyContent: 'center' }}>
      <Glyph d={d} />
    </Chunky>
  );

  return (
    <Screen scroll={false} header={<Header title={name as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/pictures' as Href))} />} contentStyle={{ alignItems: 'center', gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'stretch', direction: 'ltr' }}>
        <Chunky tone="card" faceStyle={{ paddingVertical: space.sm, paddingHorizontal: space.md, alignItems: 'center', justifyContent: 'center', flex: 1 }}>
          <PictureThumb picture={picture} cell={picture.height > 7 ? 7 : 9} />
        </Chunky>
        <Chunky tone="card" faceStyle={{ paddingVertical: space.sm, paddingHorizontal: space.lg, alignItems: 'center', justifyContent: 'center', flex: 1 }}>
          <Txt variant="label" tint={color.inkSoft}>
            {t('game.pictures.bricks')}
          </Txt>
          <Txt variant="title" testID="pic-count" style={{ writingDirection: 'ltr' }}>
            {state.placed.length} / {total}
          </Txt>
        </Chunky>
      </View>

      <View
        {...pan.panHandlers}
        testID="pic-wall"
        style={{ width: cell * COLS + 12, height: cell * ROWS + 12, padding: 6, borderRadius: 22, backgroundColor: '#DCEEFB', borderWidth: 3, borderColor: '#BCDDF5', direction: 'ltr', overflow: 'hidden' }}>
        <View style={{ flex: 1 }}>
          {/* The places still to fill: in colour, as plain outlines, or not shown at all. */}
          {picture.tier < 3
            ? state.queue.map((i) => {
                const s = picture.slots[i];
                return picture.tier === 1 ? (
                  <View key={`o${i}`} style={{ position: 'absolute', left: s.x * cell, top: top(s.y), flexDirection: 'row' }}>
                    {Array.from({ length: s.w }, (_, k) => (
                      <Slice key={k} size={cell} tint={s.color} joinLeft={k > 0} joinRight={k < s.w - 1} stud={false} ghost />
                    ))}
                  </View>
                ) : (
                  <View
                    key={`o${i}`}
                    style={{ position: 'absolute', left: s.x * cell + 2, top: top(s.y) + 2, width: s.w * cell - 4, height: cell - 4, borderRadius: cell * 0.2, borderWidth: 2, borderStyle: 'dashed', borderColor: '#8FBBDD' }}
                  />
                );
              })
            : null}
          {state.placed.map((i) => {
            const s = picture.slots[i];
            const covered = state.placed.some((j) => {
              const u = picture.slots[j];
              return u.y === s.y + 1;
            });
            return (
              <View key={`b${i}`} style={{ position: 'absolute', left: s.x * cell, top: top(s.y), flexDirection: 'row' }}>
                {Array.from({ length: s.w }, (_, k) => {
                  const under = covered && state.placed.some((j) => {
                    const u = picture.slots[j];
                    return u.y === s.y + 1 && u.x <= s.x + k && s.x + k < u.x + u.w;
                  });
                  return <Slice key={k} size={cell} tint={s.color} joinLeft={k > 0} joinRight={k < s.w - 1} stud={!under} />;
                })}
              </View>
            );
          })}
          {p && land !== null && land !== p.y ? (
            <View
              pointerEvents="none"
              style={{ position: 'absolute', left: p.x * cell + 1, top: top(land + p.h - 1) + 1, width: p.w * cell - 2, height: p.h * cell - 2, borderRadius: cell * 0.2, borderWidth: 3, borderColor: color.ink, opacity: 0.35 }}
            />
          ) : null}
          {p
            ? Array.from({ length: p.w * p.h }, (_, k) => {
                const i = k % p.w;
                const j = Math.floor(k / p.w);
                return (
                  <View key={`p${k}`} style={{ position: 'absolute', left: (p.x + i) * cell, top: top(p.y + j) }}>
                    <Slice size={cell} tint={p.color} joinLeft={i > 0} joinRight={i < p.w - 1} stud={j === p.h - 1} />
                  </View>
                );
              })
            : null}
        </View>

        {oops && !state.done ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: '30%', alignItems: 'center' }}>
            <View style={{ backgroundColor: color.ink, borderRadius: 18, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
              <Txt variant="bodyBold" tint={color.white} testID="pic-oops">
                {t('game.pictures.oops')}
              </Txt>
            </View>
          </View>
        ) : null}

        {state.done ? (
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: 'rgba(255,247,232,0.95)', alignItems: 'center', gap: space.sm, padding: space.md, borderBottomLeftRadius: 22, borderBottomRightRadius: 22 }}>
            <Torki size={110} pose="dance" />
            <Txt variant="title" center testID="pic-done">
              {t('game.pictures.done')}
            </Txt>
            <Stars count={pictureStars(state.mistakes)} size={34} />
            {!own && next ? <Button label={t('game.pictures.next')} icon="next" size="lg" center onPress={() => router.replace(`/picture/${next.id}` as Href)} testID="pic-next" /> : null}
            <Button label={t('game.rain.again')} icon="undo" tone="quiet" center onPress={restart} testID="pic-again" />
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
        {t(`game.pictures.hint${picture.tier}`)}
      </Txt>
    </Screen>
  );
}
