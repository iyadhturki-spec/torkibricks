import { create } from 'zustand';

import { storage } from '@/data/storage';

import { ISLANDS, LEVELS } from './levels';
import { SKILL_OF, SKILLS, type Skill } from './types';

const KEY = 'game.v1';

interface Saved {
  stars: Record<string, number>;
  bestMs: Record<string, number>;
}

interface GameState extends Saved {
  ready: boolean;
  load: () => Promise<void>;
  win: (levelId: string, stars: number, ms?: number) => void;
  reset: () => void;
}

export const useGame = create<GameState>((set, get) => ({
  stars: {},
  bestMs: {},
  ready: false,
  load: async () => {
    try {
      const raw = await storage.get(KEY);
      const saved = raw ? (JSON.parse(raw) as Partial<Saved>) : {};
      set({ stars: saved.stars ?? {}, bestMs: saved.bestMs ?? {}, ready: true });
    } catch {
      set({ ready: true });
    }
  },
  win: (levelId, stars, ms) => {
    const s = get();
    const next: Saved = {
      stars: { ...s.stars, [levelId]: Math.max(s.stars[levelId] ?? 0, stars) },
      bestMs: ms && (!s.bestMs[levelId] || ms < s.bestMs[levelId]) ? { ...s.bestMs, [levelId]: ms } : s.bestMs,
    };
    set(next);
    void storage.set(KEY, JSON.stringify(next));
  },
  reset: () => {
    set({ stars: {}, bestMs: {} });
    void storage.remove(KEY);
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

export function skillSummary(stars: Record<string, number>): { skill: Skill; won: number; total: number; stars: number }[] {
  return SKILLS.map((skill) => {
    const levels = LEVELS.filter((l) => SKILL_OF[l.kind] === skill);
    return {
      skill,
      total: levels.length,
      won: levels.filter((l) => stars[l.id]).length,
      stars: levels.reduce((sum, l) => sum + (stars[l.id] ?? 0), 0),
    };
  });
}
