import { create } from 'zustand';

import { storage } from '@/data/storage';

import { ISLANDS, LEVELS } from './levels';
import { PICTURES, type PictureTier } from './pictures';
import { setMuted } from './sound';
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
  reset: () => void;
}

export const useGame = create<GameState>((set, get) => ({
  stars: {},
  bestMs: {},
  lastDay: '',
  streak: 0,
  quiet: false,
  ready: false,
  load: async () => {
    try {
      const raw = await storage.get(KEY);
      const saved = raw ? (JSON.parse(raw) as Partial<Saved>) : {};
      setMuted(Boolean(saved.quiet));
      set({ stars: saved.stars ?? {}, bestMs: saved.bestMs ?? {}, lastDay: saved.lastDay ?? '', streak: saved.streak ?? 0, quiet: Boolean(saved.quiet), ready: true });
    } catch {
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
    };
    set(next);
    void storage.set(KEY, JSON.stringify(next));
  },
  setQuiet: (quiet) => {
    setMuted(quiet);
    set({ quiet });
    const { stars, bestMs, lastDay, streak } = get();
    void storage.set(KEY, JSON.stringify({ stars, bestMs, lastDay, streak, quiet } satisfies Saved));
  },
  reset: () => {
    const quiet = get().quiet;
    set({ stars: {}, bestMs: {}, lastDay: '', streak: 0 });
    void storage.set(KEY, JSON.stringify({ stars: {}, bestMs: {}, lastDay: '', streak: 0, quiet } satisfies Saved));
  },
}));

export function doneOnIsland(stars: Record<string, number>, islandId: string): number {
  const island = ISLANDS.find((i) => i.id === islandId);
  return island ? island.levels.filter((l) => stars[l.id]).length : 0;
}

/** A level opens when the one before it is won. */
export function isOpen(stars: Record<string, number>, levelId: string): boolean {
  const level = LEVELS.find((l) => l.id === levelId);
  if (!level || level.n <= 1) return true;
  return Boolean(stars[`${level.island}-${level.n - 1}`]);
}

/** Everything that can be won, with the skill it trains: island games, story scenes (planning) and brick pictures (eye and hand). */
export const SKILL_ITEMS: { id: string; skill: Skill }[] = [
  ...LEVELS.map((l) => ({ id: l.id, skill: SKILL_OF[l.kind] })),
  ...STORY.map((s) => ({ id: `story-${s.id}`, skill: 'sequence' as Skill })),
  ...PICTURES.map((p) => ({ id: `pic-${p.id}`, skill: 'motor' as Skill })),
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

/** Stickers: one for each finished island, story world and step of the brick pictures. Earned, never bought. */
export type Sticker = { id: string; kind: 'island'; island: string; earned: boolean } | { id: string; kind: 'world'; world: StoryWorld; earned: boolean } | { id: string; kind: 'pictures'; tier: PictureTier; earned: boolean };

export function stickers(stars: Record<string, number>): Sticker[] {
  const all = (ids: string[]) => ids.length > 0 && ids.every((id) => stars[id]);
  return [
    ...ISLANDS.filter((i) => !i.soon).map((i) => ({ id: `island-${i.id}`, kind: 'island' as const, island: i.id, earned: all(i.levels.map((l) => l.id)) })),
    ...WORLDS.map((world) => ({ id: `world-${world}`, kind: 'world' as const, world, earned: all(STORY.filter((s) => s.world === world).map((s) => `story-${s.id}`)) })),
    ...([1, 2, 3] as const).map((tier) => ({ id: `pictures-${tier}`, kind: 'pictures' as const, tier, earned: all(PICTURES.filter((p) => p.tier === tier).map((p) => `pic-${p.id}`)) })),
  ];
}
