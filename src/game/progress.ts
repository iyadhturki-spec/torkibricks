import { create } from 'zustand';

import { storage } from '@/data/storage';

import { CHALLENGES } from '@/domain/challenges';

import { BIG_BUILDS, GUIDED, starOf } from './bigbuilds';
import { ISLANDS, LEVELS } from './levels';
import { MISSIONS, RELAYS } from './missions';
import { canOpen } from './open';
import { PICTURES, type PictureTier } from './pictures';
import { QUESTS } from './quests';
import { SCENARIOS, type ShopType } from './workshop';
import { setMusic, setMuted } from './sound';
import { STORY, WORLDS, type StoryWorld } from './story';
import { SKILL_OF, SKILLS, type Skill } from './types';

const KEY = 'game.v1';

interface Saved {
  stars: Record<string, number>;
  bestMs: Record<string, number>;
  /** The last day a game was won (YYYY-MM-DD, device time) and how many days in a row that makes. */
  lastDay: string;
  streak: number;
  quiet: boolean;
  /** Background music. On unless a grown-up switches it off. */
  music: boolean;
}

export const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** The streak after a win today: the same day keeps it, the next day adds one, a gap starts again. */
export function nextStreak(lastDay: string, streak: number, today: string): number {
  if (lastDay === today) return Math.max(streak, 1);
  const y = new Date(`${today}T12:00:00`);
  y.setDate(y.getDate() - 1);
  return lastDay === dayOf(y) ? streak + 1 : 1;
}

interface GameState extends Saved {
  ready: boolean;
  load: () => Promise<void>;
  win: (levelId: string, stars: number, ms?: number) => void;
  setQuiet: (quiet: boolean) => void;
  setMusicOn: (music: boolean) => void;
  reset: () => void;
}

export const useGame = create<GameState>((set, get) => ({
  stars: {},
  bestMs: {},
  lastDay: '',
  streak: 0,
  quiet: false,
  music: true,
  ready: false,
  load: async () => {
    try {
      const raw = await storage.get(KEY);
      const saved = raw ? (JSON.parse(raw) as Partial<Saved>) : {};
      setMuted(Boolean(saved.quiet));
      setMusic(saved.music !== false);
      set({ stars: saved.stars ?? {}, bestMs: saved.bestMs ?? {}, lastDay: saved.lastDay ?? '', streak: saved.streak ?? 0, quiet: Boolean(saved.quiet), music: saved.music !== false, ready: true });
    } catch {
      setMusic(true);
      set({ ready: true });
    }
  },
  win: (levelId, stars, ms) => {
    const s = get();
    const today = dayOf(new Date());
    const next: Saved = {
      stars: { ...s.stars, [levelId]: Math.max(s.stars[levelId] ?? 0, stars) },
      bestMs: ms && (!s.bestMs[levelId] || ms < s.bestMs[levelId]) ? { ...s.bestMs, [levelId]: ms } : s.bestMs,
      lastDay: today,
      streak: nextStreak(s.lastDay, s.streak, today),
      quiet: s.quiet,
      music: s.music,
    };
    set(next);
    void storage.set(KEY, JSON.stringify(next));
  },
  setQuiet: (quiet) => {
    setMuted(quiet);
    set({ quiet });
    const { stars, bestMs, lastDay, streak, music } = get();
    void storage.set(KEY, JSON.stringify({ stars, bestMs, lastDay, streak, quiet, music } satisfies Saved));
  },
  setMusicOn: (music) => {
    setMusic(music);
    set({ music });
    const { stars, bestMs, lastDay, streak, quiet } = get();
    void storage.set(KEY, JSON.stringify({ stars, bestMs, lastDay, streak, quiet, music } satisfies Saved));
  },
  reset: () => {
    const { quiet, music } = get();
    set({ stars: {}, bestMs: {}, lastDay: '', streak: 0 });
    void storage.set(KEY, JSON.stringify({ stars: {}, bestMs: {}, lastDay: '', streak: 0, quiet, music } satisfies Saved));
  },
}));

export function doneOnIsland(stars: Record<string, number>, islandId: string): number {
  const island = ISLANDS.find((i) => i.id === islandId);
  return island ? island.levels.filter((l) => stars[l.id]).length : 0;
}

/** A level opens when the ones before it are won; one of them may be left for later. */
export function isOpen(stars: Record<string, number>, levelId: string): boolean {
  const level = LEVELS.find((l) => l.id === levelId);
  if (!level) return true;
  const row = LEVELS.filter((l) => l.island === level.island).map((l) => l.id);
  return canOpen(stars, row, row.indexOf(levelId));
}

/** Everything that can be won, with the skill it trains: island games, story scenes (planning) and brick pictures (eye and hand). */
/** What each kind of workshop challenge trains. */
const SHOP_SKILL: Record<ShopType, Skill> = { blueprint: 'spatial', budget: 'sequence', strong: 'sequence', pattern: 'discrimination', memory: 'memory', machine: 'maths', steps: 'sequence', event: 'sequence' };
export const SKILL_ITEMS: { id: string; skill: Skill }[] = [
  ...LEVELS.map((l) => ({ id: l.id, skill: SKILL_OF[l.kind] })),
  ...STORY.map((s) => ({ id: `story-${s.id}`, skill: 'sequence' as Skill })),
  ...MISSIONS.map((m) => ({ id: `mission-${m.id}`, skill: (m.auto ? 'spatial' : 'sequence') as Skill })),
  ...RELAYS.map((m) => ({ id: `mission-${m.id}`, skill: 'sequence' as Skill })),
  ...QUESTS.map((q) => ({ id: `quest-${q.id}`, skill: 'spatial' as Skill })),
  ...SCENARIOS.map((s) => ({ id: `shop-${s.id}`, skill: SHOP_SKILL[s.type] })),
  ...PICTURES.map((p) => ({ id: `pic-${p.id}`, skill: 'motor' as Skill })),
  ...GUIDED.map((g) => ({ id: starOf(g), skill: 'spatial' as Skill })),
  ...CHALLENGES.map((c) => ({ id: `real-${c.id}`, skill: 'motor' as Skill })),
];

export function skillSummary(stars: Record<string, number>): { skill: Skill; won: number; total: number; stars: number }[] {
  return SKILLS.map((skill) => {
    const items = SKILL_ITEMS.filter((l) => l.skill === skill);
    return {
      skill,
      total: items.length,
      won: items.filter((l) => stars[l.id]).length,
      stars: items.reduce((sum, l) => sum + (stars[l.id] ?? 0), 0),
    };
  });
}

/** Stickers: one for each finished island, story world and step of the brick pictures, and one for building with real bricks. Earned, never bought. */
export type Sticker = { id: string; kind: 'island'; island: string; earned: boolean } | { id: string; kind: 'world'; world: StoryWorld; earned: boolean } | { id: string; kind: 'pictures'; tier: PictureTier; earned: boolean }
  | { id: string; kind: 'real'; earned: boolean }
  | { id: string; kind: 'missions'; earned: boolean }
  | { id: string; kind: 'builds'; earned: boolean };

/** Real builds needed for the real-bricks sticker. */
export const REAL_GOAL = 5;

export function stickers(stars: Record<string, number>): Sticker[] {
  const all = (ids: string[]) => ids.length > 0 && ids.every((id) => stars[id]);
  return [
    ...ISLANDS.filter((i) => !i.soon).map((i) => ({ id: `island-${i.id}`, kind: 'island' as const, island: i.id, earned: all(i.levels.map((l) => l.id)) })),
    ...WORLDS.map((world) => ({ id: `world-${world}`, kind: 'world' as const, world, earned: all(STORY.filter((s) => s.world === world).map((s) => `story-${s.id}`)) })),
    ...([1, 2, 3] as const).map((tier) => ({ id: `pictures-${tier}`, kind: 'pictures' as const, tier, earned: all(PICTURES.filter((p) => p.tier === tier).map((p) => `pic-${p.id}`)) })),
    { id: 'real', kind: 'real' as const, earned: CHALLENGES.filter((c) => stars[`real-${c.id}`]).length >= REAL_GOAL },
    { id: 'builds', kind: 'builds' as const, earned: all(BIG_BUILDS.map(starOf)) },
    { id: 'missions', kind: 'missions' as const, earned: all(MISSIONS.map((m) => `mission-${m.id}`)) },
  ];
}

/** How far a skill has come, in four plain steps for the parent report. */
export type Stage = 'none' | 'started' | 'growing' | 'strong';
export const stageOf = (won: number, total: number): Stage => (won === 0 || total === 0 ? 'none' : won / total < 0.34 ? 'started' : won / total < 0.75 ? 'growing' : 'strong');

export interface Report {
  won: number;
  total: number;
  stars: number;
  skills: { skill: Skill; won: number; total: number; stage: Stage }[];
  /** Up to two skills the child has played most of. */
  strongest: Skill[];
  /** Up to two skills with the most left to play. */
  next: Skill[];
}

/** A record of play for a parent, teacher or therapist. It describes what was played, it does not assess the child. */
export function report(stars: Record<string, number>): Report {
  const skills = skillSummary(stars).map((s) => ({ skill: s.skill, won: s.won, total: s.total, stage: stageOf(s.won, s.total) }));
  const ratio = (s: { won: number; total: number }) => (s.total ? s.won / s.total : 0);
  const played = skills.filter((s) => s.won > 0);
  return {
    won: skills.reduce((n, s) => n + s.won, 0),
    total: skills.reduce((n, s) => n + s.total, 0),
    stars: SKILL_ITEMS.reduce((n, i) => n + (stars[i.id] ?? 0), 0),
    skills,
    strongest: [...played].sort((a, b) => ratio(b) - ratio(a)).slice(0, 2).map((s) => s.skill),
    next: skills.filter((s) => ratio(s) < 1).sort((a, b) => ratio(a) - ratio(b)).slice(0, 2).map((s) => s.skill),
  };
}
