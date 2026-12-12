import { router } from 'expo-router';
import qrcode from 'qrcode-generator';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { storage } from '@/data/storage';
import { BrickView, Button, Chunky, color, Field, Header, Screen, space, Torki, Txt } from '@/design';
import { buildCode, gateQuestion, missionCode, readBuild, readMission, tidy } from '@/game/codes';
import { kept, MINE_KEY, MINE_ROOM, readMine, type Mine } from '@/game/editor';
import { SHELF_ROOM, type Model } from '@/game/shelf';
import { useT } from '@/i18n';

const SHELF_KEY = 'shelf.v1';

/** A code as a picture to scan. It holds the code's letters and nothing else. */
function Qr({ text, testID }: { text: string; testID?: string }) {
  const cells = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(tidy(text), 'Alphanumeric');
    qr.make();
    const n = qr.getModuleCount();
    const dark: { r: number; c: number }[] = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) dark.push({ r, c });
    return { n, dark };
  }, [text]);
  return (
    <View style={{ direction: 'ltr', backgroundColor: color.white, padding: 8, borderRadius: 8 }} testID={testID}>
      <Svg width={132} height={132} viewBox={`0 0 ${cells.n} ${cells.n}`}>
        {cells.dark.map((d) => (
          <Rect key={`${d.r},${d.c}`} x={d.c} y={d.r} width={1.03} height={1.03} fill={color.ink} />
        ))}
      </Svg>
    </View>
  );
}

/** A kept build, replayed piece by piece in the order it is written, with its code. */
function BuildCard({ model, n }: { model: Model; n: number }) {
  const { t } = useT();
  const bricks = useMemo(() => model.map((p, i) => ({ ...p, id: `r${i}` })), [model]);
  const [shown, setShown] = useState(model.length);
  const [playing, setPlaying] = useState(false);
  const code = useMemo(() => buildCode(model), [model]);
  useEffect(() => {
    if (!playing) return;
    const tick = setInterval(() => {
      setShown((k) => {
        if (k + 1 >= bricks.length) {
          clearInterval(tick);
          setPlaying(false);
        }
        return Math.min(bricks.length, k + 1);
      });
    }, 450);
    return () => clearInterval(tick);
  }, [playing, bricks.length]);
  return (
    <Chunky tone="card" faceStyle={{ padding: space.md, gap: space.sm }} testID={`share-build-${n}`}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md }}>
        {/* A picture of a real thing: never mirrored for Arabic. */}
        <View style={{ width: 190, direction: 'ltr' }}>
          <BrickView items={bricks.map((brick, i) => ({ brick, isNew: i === shown - 1 && playing, ghost: i >= shown }))} dimOld={false} frame={bricks} height={150} />
        </View>
        <View style={{ flex: 1, minWidth: 180, gap: space.xs }}>
          <Txt variant="bodyBold">{t('game.share.build', { n: n + 1, count: model.length })}</Txt>
          <Txt variant="small" tint={color.inkSoft} testID={`share-build-${n}-step`}>
            {t('game.share.step', { now: shown, count: model.length })}
          </Txt>
          <Button
            label={t('game.share.replay')}
            icon="play"
            tone="card"
            onPress={() => {
              setShown(0);
              setPlaying(true);
            }}
            testID={`share-build-${n}-replay`}
          />
        </View>
        {code ? <Qr text={code} testID={`share-build-${n}-qr`} /> : null}
      </View>
      {code ? (
        <Txt variant="label" selectable style={{ direction: 'ltr', textAlign: 'left' }} testID={`share-build-${n}-code`}>
          {code}
        </Txt>
      ) : null}
    </Chunky>
  );
}

type Loaded = 'build' | 'mission' | 'missionUnproven' | 'bad' | 'shelfFull' | 'mineFull';

/** For grown-ups: codes that carry a build or a mission to another device, and a replay of each kept build. */
export default function Share() {
  const { t } = useT();
  const question = useMemo(() => gateQuestion(Math.floor(Math.random() * 1000)), []);
  const [answer, setAnswer] = useState('');
  const [open, setOpen] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [models, setModels] = useState<Model[]>([]);
  const [mine, setMine] = useState<Mine[]>([]);
  const [typed, setTyped] = useState('');
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    void storage.get(SHELF_KEY).then((text) => {
      try {
        const list = JSON.parse(text ?? '[]') as Model[];
        setModels(Array.isArray(list) ? list.filter((m) => Array.isArray(m) && m.length > 0) : []);
      } catch {
        setModels([]);
      }
    });
    void storage.get(MINE_KEY).then((text) => setMine(readMine(text)));
  }, []);

  const load = () => {
    const build = readBuild(typed);
    if (build) {
      if (models.length >= SHELF_ROOM) return setLoaded('shelfFull');
      const next = [...models, build];
      setModels(next);
      void storage.set(SHELF_KEY, JSON.stringify(next));
      setTyped('');
      return setLoaded('build');
    }
    const draft = readMission(typed);
    if (draft) {
      if (mine.length >= MINE_ROOM) return setLoaded('mineFull');
      // A code is only ever made for a proven mission, but a typed code is checked again here.
      const entry = kept(draft);
      const next = [...mine, entry];
      setMine(next);
      void storage.set(MINE_KEY, JSON.stringify(next));
      setTyped('');
      return setLoaded(entry.proven ? 'mission' : 'missionUnproven');
    }
    setLoaded('bad');
  };

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  if (!open) {
    return (
      <Screen header={<Header title={t('game.share.title') as string} onBack={leave} />}>
        <Chunky tone="card" faceStyle={{ padding: space.lg, gap: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Torki size={84} pose="stand" />
            <Txt variant="bodyBold" style={{ flex: 1 }}>
              {t('game.share.gate')}
            </Txt>
          </View>
          <Field label={t('game.share.question', { a: question.a, b: question.b }) as string} value={answer} onChangeText={setAnswer} maxLength={3} />
          {wrong ? (
            <Txt variant="label" tint={color.stopDeep} testID="share-gate-wrong">
              {t('game.share.gateWrong')}
            </Txt>
          ) : null}
          <Button
            label={t('game.share.enter')}
            tone="go"
            onPress={() => {
              const ok = Number(answer.trim()) === question.answer;
              setWrong(!ok);
              setOpen(ok);
            }}
            testID="share-gate-ok"
          />
        </Chunky>
      </Screen>
    );
  }

  const proven = mine.map((m, i) => ({ m, i })).filter((x) => x.m.proven);
  return (
    <Screen header={<Header title={t('game.share.title') as string} onBack={leave} />}>
      <Txt tint={color.inkSoft} testID="share-open">
        {t('game.share.about')}
      </Txt>

      <Txt variant="title" accessibilityRole="header">
        {t('game.share.builds')}
      </Txt>
      {models.length === 0 ? <Txt tint={color.inkSoft}>{t('game.share.noBuilds')}</Txt> : null}
      {models.map((model, n) => (
        <BuildCard key={n} model={model} n={n} />
      ))}

      <Txt variant="title" accessibilityRole="header">
        {t('game.share.missions')}
      </Txt>
      {proven.length === 0 ? <Txt tint={color.inkSoft}>{t('game.share.noMissions')}</Txt> : null}
      {proven.map(({ m, i }) => {
        const code = missionCode(m.draft);
        return code ? (
          <Chunky key={i} tone="card" faceStyle={{ padding: space.md, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md }} testID={`share-mission-${i}`}>
            <View style={{ flex: 1, minWidth: 180, gap: space.xs }}>
              <Txt variant="bodyBold">{t('game.shop.mine.name', { n: i + 1 })}</Txt>
              <Txt variant="label" selectable style={{ direction: 'ltr', textAlign: 'left' }} testID={`share-mission-${i}-code`}>
                {code}
              </Txt>
            </View>
            <Qr text={code} />
          </Chunky>
        ) : null;
      })}

      <Txt variant="title" accessibilityRole="header">
        {t('game.share.load')}
      </Txt>
      <Chunky tone="card" faceStyle={{ padding: space.md, gap: space.sm }}>
        <Field label={t('game.share.loadLabel') as string} value={typed} onChangeText={setTyped} maxLength={900} />
        {loaded ? (
          <Txt variant="label" tint={loaded === 'build' || loaded === 'mission' || loaded === 'missionUnproven' ? color.go : color.stopDeep} testID={`share-loaded-${loaded}`}>
            {t(`game.share.loaded.${loaded}`)}
          </Txt>
        ) : null}
        <Button label={t('game.share.loadGo')} tone="go" onPress={load} testID="share-load" />
      </Chunky>
    </Screen>
  );
}
