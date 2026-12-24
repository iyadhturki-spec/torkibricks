import { router } from 'expo-router';
import { View } from 'react-native';

import { BrickView, Chunky, color, Header, Icon, Screen, space, Torki, type TorkiPose, Txt } from '@/design';
import { getIsland } from '@/game/levels';
import { PICTURES } from '@/game/pictures';
import { REAL_GOAL, stickers, type Sticker, useGame } from '@/game/progress';
import type { StoryWorld } from '@/game/story';
import { PictureThumb } from '@/game/ui/RainBits';
import { useT } from '@/i18n';

/** Each story world gives a different Turki. */
const WORLD_POSE: Record<StoryWorld, TorkiPose> = { journey: 'wave', rescue: 'point', jungle: 'cheer', pond: 'listen', ice: 'thumb' };

function Art({ sticker }: { sticker: Sticker }) {
  if (sticker.kind === 'world') return <Torki pose={WORLD_POSE[sticker.world]} size={104} />;
  if (sticker.kind === 'island') {
    const build = getIsland(sticker.island)?.build ?? [];
    return (
      <View style={{ width: 120, direction: 'ltr' }}>
        <BrickView items={build.map((brick) => ({ brick, isNew: false }))} dimOld={false} height={104} />
      </View>
    );
  }
  if (sticker.kind === 'real') return <Torki pose="dance" size={104} />;
  if (sticker.kind === 'builds') return <Torki pose="thumb" size={104} />;
  if (sticker.kind === 'missions') return <Torki pose="cheer" size={104} />;
  const last = PICTURES.filter((p) => p.tier === sticker.tier).slice(-1)[0];
  return last ? <PictureThumb picture={last} cell={11} /> : null;
}

/** The sticker book: things the child has finished. Stickers are only ever earned by playing. */
export default function Stickers() {
  const { t } = useT();
  const stars = useGame((s) => s.stars);
  const list = stickers(stars);
  const name = (s: Sticker) =>
    s.kind === 'island' ? t(`game.islands.${s.island}`) : s.kind === 'world' ? t(`game.story.worlds.${s.world}.title`) : s.kind === 'real' ? t('game.real.title') : s.kind === 'builds' ? t('game.guide.title') : s.kind === 'missions' ? t('game.mission.title') : t(`game.pictures.tier${s.tier}`);

  return (
    <Screen header={<Header title={t('game.stickers.title') as string} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <Txt variant="heading" center testID="sticker-count">
        {t('game.stickers.body', { count: list.filter((s) => s.earned).length, total: list.length })}
      </Txt>
      <Txt tint={color.inkSoft} center>
        {t('game.stickers.how')}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, justifyContent: 'center' }}>
        {list.map((s) => (
          <Chunky
            key={s.id}
            tone={s.earned ? 'warn' : 'quiet'}
            depth="lg"
            round="xl"
            testID={`sticker-${s.id}${s.earned ? '-won' : ''}`}
            style={{ width: 164 }}
            faceStyle={{ padding: space.md, alignItems: 'center', justifyContent: 'space-between', gap: space.sm, minHeight: 190 }}>
            <View style={{ height: 110, alignItems: 'center', justifyContent: 'center', opacity: s.earned ? 1 : 0.18 }}>
              <Art sticker={s} />
            </View>
            {s.earned ? (
              <Txt variant="bodyBold" center>
                {name(s)}
              </Txt>
            ) : (
              <View style={{ alignItems: 'center', gap: 2 }}>
                <Icon name="lock" size={20} tint={color.inkFaint} />
                <Txt variant="small" tint={color.inkSoft} center>
                  {t(`game.stickers.${s.kind}`, { name: name(s), count: REAL_GOAL })}
                </Txt>
              </View>
            )}
          </Chunky>
        ))}
      </View>
    </Screen>
  );
}
