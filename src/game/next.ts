/** What to play next: rules without a screen. */
import { BIG_BUILDS, starOf } from './bigbuilds';
import { ISLANDS } from './levels';
import { MISSIONS } from './missions';
import { canOpen } from './open';
import { PICTURES } from './pictures';
import { QUESTS } from './quests';
import { STORY } from './story';

export type Track = 'build' | 'mission' | 'story' | 'island' | 'quest';
export interface NextUp {
  track: Track;
  id: string;
  /** Where it opens. */
  href: string;
}

type Stars = Record<string, number>;

/** The first thing of each track that is open and not won yet. */
function firstOf(track: Track, stars: Stars): NextUp | null {
  const pick = (ids: string[], href: (i: number) => string, name: (i: number) => string): NextUp | null => {
    const i = ids.findIndex((id, n) => !stars[id] && canOpen(stars, ids, n));
    return i < 0 ? null : { track, id: name(i), href: href(i) };
  };
  if (track === 'build') return pick(BIG_BUILDS.map(starOf), (i) => `/build/${BIG_BUILDS[i].id}`, (i) => BIG_BUILDS[i].id);
  if (track === 'mission') return pick(MISSIONS.map((m) => `mission-${m.id}`), (i) => `/mission/${MISSIONS[i].id}`, (i) => MISSIONS[i].id);
  if (track === 'story') return pick(STORY.map((s) => `story-${s.id}`), (i) => `/story/${STORY[i].id}`, (i) => STORY[i].id);
  if (track === 'quest') return pick(QUESTS.map((q) => `quest-${q.id}`), (i) => `/quest/${QUESTS[i].id}`, (i) => QUESTS[i].id);
  // The island played least is the one to go to, so every skill gets its turn.
  const open = ISLANDS.filter((i) => !i.soon).map((i) => ({ i, left: i.levels.filter((l) => !stars[l.id]) }));
  const least = open.filter((o) => o.left.length > 0).sort((a, b) => b.left.length - a.left.length)[0];
  return least ? { track, id: least.i.id, href: `/play/${least.left[0].id}` } : null;
}

const TRACKS: Track[] = ['build', 'story', 'island', 'mission', 'quest'];

/** One thing to play next. It goes round the kinds of play with every win, so no two in a row are alike. Null when all is won. */
export function nextUp(stars: Stars): NextUp | null {
  const wins = Object.values(stars).filter(Boolean).length;
  for (let k = 0; k < TRACKS.length; k++) {
    const found = firstOf(TRACKS[(wins + k) % TRACKS.length], stars);
    if (found) return found;
  }
  return null;
}

const count = (stars: Stars, ids: string[]) => ({ won: ids.filter((id) => stars[id]).length, total: ids.length });
/** How far each door of the first screen has come. */
export function doorCounts(stars: Stars) {
  return {
    build: count(stars, BIG_BUILDS.map(starOf)),
    adventures: count(stars, [...MISSIONS.map((m) => `mission-${m.id}`), ...STORY.map((s) => `story-${s.id}`)]),
    islands: count(stars, ISLANDS.filter((i) => !i.soon).flatMap((i) => i.levels.map((l) => l.id))),
    pictures: count(stars, PICTURES.map((p) => `pic-${p.id}`)),
  };
}
