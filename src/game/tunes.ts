/**
 * The background tunes, one for each part of the game, written as plain notes (MIDI numbers) in
 * tunes.json so the browser (sound.ts) and the sound files for phones (tools/render-sounds.js)
 * play exactly the same music. Each tune has eight chords, a broken-chord pattern, a bass note and a melody on top.
 */
import data from './tunes.json';

export type TuneName = 'map' | 'play' | 'story' | 'mission' | 'world' | 'rain';
export interface Tune {
  /** Seconds per step; a chord lasts eight steps. */
  beat: number;
  lead: 'sine' | 'triangle';
  /** A bass note every this many steps. */
  bassEvery: number;
  chords: number[][];
  shape: number[];
  /** One entry per step; 0 holds the note before. */
  melody: number[];
}
export const TUNES = data as Record<TuneName, Tune>;
export const TUNE_NAMES = Object.keys(TUNES) as TuneName[];

export const pitch = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export interface TuneNote {
  freq: number;
  /** Length in seconds. */
  length: number;
  gain: number;
  voice: 'sine' | 'triangle';
}

/** The notes that start on one step of a tune: the broken chord, now and then the bass, and the melody when it moves. */
export function notesAt(tune: Tune, step: number): TuneNote[] {
  const perChord = tune.shape.length;
  const total = tune.chords.length * perChord;
  const s = ((step % total) + total) % total;
  const chord = tune.chords[Math.floor(s / perChord)];
  const i = s % perChord;
  const out: TuneNote[] = [{ freq: pitch(chord[tune.shape[i]]), length: tune.beat * 2.2, gain: 0.28, voice: 'sine' }];
  if (i % tune.bassEvery === 0) out.push({ freq: pitch(chord[0] - 12), length: tune.beat * (tune.bassEvery - 1), gain: 0.55, voice: 'triangle' });
  const m = tune.melody[s];
  if (m) {
    let held = 1;
    while (held < 8 && !tune.melody[(s + held) % total]) held++;
    out.push({ freq: pitch(m), length: tune.beat * (held + 0.6), gain: tune.lead === 'sine' ? 0.5 : 0.36, voice: tune.lead });
  }
  return out;
}

/** Which tune belongs to a screen. */
export function tuneFor(path: string): TuneName {
  if (path.startsWith('/mission') || path.startsWith('/workshop')) return 'mission';
  if (path.startsWith('/story')) return 'story';
  if (path.startsWith('/world') || path.startsWith('/quest')) return 'world';
  if (path.startsWith('/picture') || path.startsWith('/rain')) return 'rain';
  if (path.startsWith('/island') || path.startsWith('/play') || path.startsWith('/real')) return 'play';
  return 'map';
}
