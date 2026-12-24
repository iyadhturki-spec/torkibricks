import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { storage } from '@/data/storage';
import { topOf, type Brick } from '@/domain/challenges';
import { BrickView, Button, Chunky, color, Icon, IconButton, Screen, space, Torki, Txt } from '@/design';
import { BIG_BUILDS, getGuided, GUIDED, type Guided, piecesIn, starOf } from '@/game/bigbuilds';
import { offer, places, resume, stepNow } from '@/game/guide';
import { useGame } from '@/game/progress';
import { hurray } from '@/game/hurray';
import { click, nope, unclick } from '@/game/sound';
import { Table3D } from '@/game/ui/Table3D';
import type { Table3DProps } from '@/game/ui/Table3D.types';
import { useT } from '@/i18n';

const saveKey = (id: string) => `guide.v1.${id}`;
const NONE: Brick[] = [];
const nothing = () => undefined;

export default function BuildRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const plan = getGuided(String(id));
  const [saved, setSaved] = useState<Set<string> | null>(null);
  useEffect(() => {
    if (!plan) return;
    let live = true;
    setSaved(null);
    storage
      .get(saveKey(plan.id))
      .catch(() => null)
      .then((raw) => live && setSaved(resume(plan, raw)));
    return () => {
      live = false;
    };
  }, [plan]);
  if (!plan) {
    return (
      <Screen>
        <Button label="OK" onPress={() => router.replace('/')} />
      </Screen>
    );
  }
  return saved ? <GuidedBuild key={plan.id} plan={plan} start={saved} /> : <Screen stage>{null}</Screen>;
}

/**
 * A model built step by step on the 3D table. The tray holds the pieces of this step, the table
 * marks where the chosen piece goes, and a touch near the mark clicks it on. There is no wrong
 * move to undo and no clock.
 */
function GuidedBuild({ plan, start }: { plan: Guided; start: Set<string> }) {
  const { t } = useT();
  const { width, height } = useWindowDimensions();
  const wide = width >= 820 && width > height;
  const win = useGame((s) => s.win);
  const all = useMemo(() => piecesIn(plan), [plan]);
  const [placed, setPlaced] = useState(start);
  const [look, setLook] = useState<string | null>(null);
  const [drop, setDrop] = useState<string | null>(null);
  const [missed, setMissed] = useState(false);
  const [effect, setEffect] = useState<Table3DProps['effect']>(null);
  const [party, setParty] = useState(0);
  const [tall, setTall] = useState(0);

  const step = stepNow(plan, placed);
  const done = step >= plan.steps.length;
  const tray = offer(plan, placed);
  // The chosen piece, or the first in the tray that has a place to go.
  const open = tray.filter((o) => places(plan, placed, o.look).length > 0);
  const held = open.find((o) => o.look === look) ?? open[0];
  const heldLook = held?.look;
  const guides = useMemo(() => (heldLook ? places(plan, placed, heldLook) : NONE), [plan, placed, heldLook]);
  const bricks = useMemo(() => all.filter((b) => placed.has(b.id)), [all, placed]);

  const keep = (next: Set<string>) => {
    setPlaced(next);
    void storage.set(saveKey(plan.id), JSON.stringify([...next]));
  };
  const put = (i: number) => {
    const b = guides[i];
    if (!b) {
      if (!done) {
        nope();
        setMissed(true);
      }
      return;
    }
    setMissed(false);
    click();
    setDrop(b.id);
    const next = new Set(placed).add(b.id);
    if (next.size < all.length) return keep(next);
    // The last piece. The save starts afresh, so the model can be built again another day.
    setPlaced(next);
    void storage.set(saveKey(plan.id), '[]');
    win(starOf(plan), 3);
    setTimeout(() => {
      hurray();
      const top = all.reduce((best, x) => (topOf(x) > topOf(best) ? x : best), all[0]);
      setEffect({ key: Date.now(), kind: 'confetti', x: top.x, y: top.y, layer: topOf(top) });
      setParty(Date.now());
    }, 350);
  };
  /** Take the last piece off again. */
  const back = () => {
    const last = [...all].reverse().find((b) => placed.has(b.id));
    if (!last) return;
    unclick();
    setDrop(null);
    setMissed(false);
    const next = new Set(placed);
    next.delete(last.id);
    keep(next);
  };
  const again = () => {
    setDrop(null);
    setParty(0);
    keep(new Set());
  };

  // Automated checks place a piece the way a touch on the mark would.
  useEffect(() => {
    const g = globalThis as { __torkiPut?: () => void };
    g.__torkiPut = () => put(0);
    return () => {
      delete g.__torkiPut;
    };
  });

  const name = (plan.big ? t(`game.guide.names.${plan.id}`) : t(`challenges.${plan.id.slice(2)}`)) as string;
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/build' as Href));
  const list = plan.big ? BIG_BUILDS : GUIDED.filter((g) => !g.big);
  const next = list[(list.indexOf(plan) + 1) % list.length];

  const chips = tray.map((o) => {
    const on = o.look === heldLook;
    const waits = places(plan, placed, o.look).length === 0;
    return (
      <Chunky key={o.look} tone={on ? 'warn' : 'card'} depth="md" round="md" onPress={() => { setLook(o.look); setMissed(false); }} disabled={waits} accessibilityRole="radio" accessibilityState={{ selected: on, disabled: waits }} accessibilityLabel={`${t(`board.colors.${o.piece.color}`)} ${o.piece.d}×${o.piece.w}`} testID={`guide-piece-${tray.indexOf(o)}`} style={{ opacity: waits ? 0.4 : 1 }} faceStyle={{ padding: 6, width: 98, alignItems: 'center' }}>
        <View style={{ width: '100%', height: 58, direction: 'ltr' }}>
          <BrickView items={[{ brick: { ...o.piece, x: 0, y: 0, z: 0 }, isNew: false }]} dimOld={false} height={58} scaleBox={{ width: 120, height: 80 }} />
        </View>
        <Txt variant="bodyBold">×{o.count}</Txt>
      </Chunky>
    );
  });

  const dock = done ? (
    <Chunky tone="go" depth="lg" round="xl" style={wide ? { width: 320 } : undefined} faceStyle={{ padding: space.md, gap: space.sm, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Torki size={72} pose="dance" />
        <View style={{ flexShrink: 1 }}>
          <Txt variant="title" tint={color.white} testID="guide-done">
            {t('game.guide.done')}
          </Txt>
          <Txt variant="label" tint={color.white}>
            {t('game.guide.gift')}
          </Txt>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center' }}>
        <Button label={t('game.guide.toWorld')} icon="home" tone="warn" onPress={() => router.push('/world' as Href)} testID="guide-world" />
        <Button label={t('game.guide.next')} iconEnd="next" tone="card" onPress={() => router.replace(`/build/${next.id}` as Href)} testID="guide-next" />
        <Button label={t('game.win.again')} tone="card" onPress={again} testID="guide-again" />
      </View>
    </Chunky>
  ) : (
    <View style={{ gap: space.sm, ...(wide ? { width: 240 } : {}) }}>
      <Txt variant="bodyBold" center tint={missed ? color.stopDeep : color.ink} testID="guide-hint">
        {missed ? t('game.guide.miss') : t('game.guide.hint')}
      </Txt>
      {wide ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center', direction: 'ltr' }}>{chips}</View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, direction: 'ltr' }} contentContainerStyle={{ gap: space.sm, flexGrow: 1, justifyContent: 'center' }}>
          {chips}
        </ScrollView>
      )}
    </View>
  );

  return (
    <Screen
      stage
      header={
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <IconButton icon="close" label={t('common.close')} onPress={leave} testID="guide-close" />
            <View style={{ flex: 1 }}>
              <Txt variant="heading" numberOfLines={1}>
                {name}
              </Txt>
            </View>
            <Txt variant="label" tint={color.inkSoft} testID="guide-step">
              {t('game.real.step', { n: Math.min(step + 1, plan.steps.length), total: plan.steps.length })}
            </Txt>
            {done ? <Icon name="check" size={28} tint={color.go} /> : <IconButton icon="undo" label={t('common.undo')} onPress={back} testID="guide-back" />}
          </View>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: color.quiet, overflow: 'hidden' }}>
            <View style={{ width: `${(placed.size / all.length) * 100}%`, height: '100%', borderRadius: 5, backgroundColor: color.go }} />
          </View>
        </View>
      }>
      <View style={{ flex: 1, minHeight: 0, flexDirection: wide ? 'row' : 'column', gap: space.md }}>
        <View style={{ flex: 1, minHeight: 0 }} onLayout={(e) => setTall(Math.floor(e.nativeEvent.layout.height))}>
          {tall > 0 ? (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
              <Table3D bricks={bricks} drop={drop} picked={null} mode="guide" piece={all[0]} full locked height={tall} guides={guides} onGuide={put} party={party} effect={effect} onCommit={nothing} onPick={nothing} onNote={nothing} onSpot={nothing} onPhoto={nothing} />
            </View>
          ) : null}
        </View>
        {dock}
      </View>
    </Screen>
  );
}
