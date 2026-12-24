/** Every line the game says aloud, in one language. The recordings are made from this list, and a test checks that none is missing. */
import { CHOICE_KINDS, makeRounds } from './engine';
import { HANDS_CARDS, LEVELS } from './levels';
import { MISSIONS, RELAYS } from './missions';
import { QUESTS } from './quests';
import { PRAISE, spoken } from './spoken';
import { STORY } from './story';
import { SCENARIOS } from './workshop';

type T = (key: string, params?: Record<string, string | number>) => unknown;

export function voiceLines(t: T, language: string): string[] {
  const out = new Set<string>();
  const say = (text: unknown) => out.add(spoken(String(text), language));
  say(`${t('game.welcome.title')} ${t('game.welcome.body')}`);
  say(`${t('game.holds.title')}. ${t('game.holds.body')}`);
  say(t('game.lookWell'));
  for (let i = 0; i < PRAISE; i++) say(t(`game.praise.${i}`));
  for (const idea of t('game.world.ideas') as string[]) say(idea);
  for (const m of [...MISSIONS, ...RELAYS]) say(t(`game.mission.goals.${m.id}`));
  for (const q of QUESTS) say(t(`game.world.quests.${q.id}.goal`));
  for (const s of SCENARIOS) say(t(`game.shop.items.${s.id}.goal`));
  for (const s of STORY) {
    say(t(`game.story.goals.${s.id}`));
    if (s.hazard) say(t(`game.story.after.${s.id}`));
  }
  for (const h of HANDS_CARDS) say(t(`game.hands.${h}`));
  const levels = [...LEVELS.map((l) => ({ id: l.id, kind: l.kind, tier: l.tier })), ...CHOICE_KINDS.flatMap((kind) => ([1, 2, 3] as const).map((tier) => ({ id: `practice-${kind}-${tier}`, kind, tier })))];
  for (const level of levels) {
    if (!CHOICE_KINDS.includes(level.kind)) continue;
    for (const round of makeRounds(level.kind, level.tier, level.id)) {
      const params: Record<string, string | number> = { ...(round.say.params ?? {}) };
      for (const key of round.colorParams ?? []) params[key] = String(t(`game.colors.${params[key]}`));
      say(t(round.say.key, params));
    }
  }
  return [...out];
}
