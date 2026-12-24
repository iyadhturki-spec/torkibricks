/**
 * The background tunes, one for each part of the game, written as plain notes (MIDI numbers) in
 * tunes.json so the browser (sound.ts) and the sound files for phones (tools/render-sounds.js)
 * play exactly the same music. Each tune has eight chords, a broken-chord pattern, a bass note and a melody on top,
 * and is played as a song of six parts (see notesAt).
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

/**
 * A tune is played as a little song of six parts, each one loop of its chords, so that it takes a
 * few minutes before anything comes round again:
 * the tune itself, an answering tune, the tune with sparkle and a light tick, a quiet part with
 * long soft chords, the tune with a second voice under it, and a bridge that rests.
 */
export type Part = 'tune' | 'answer' | 'sparkle' | 'quiet' | 'duet' | 'bridge';
export const PARTS: Part[] = ['tune', 'answer', 'sparkle', 'quiet', 'duet', 'bridge'];
/** How many steps one part lasts, and the whole song. */
export const partSteps = (tune: Tune) => tune.chords.length * tune.shape.length;
export const songSteps = (tune: Tune) => partSteps(tune) * PARTS.length;
export const partAt = (tune: Tune, step: number): Part => PARTS[Math.floor((((step % songSteps(tune)) + songSteps(tune)) % songSteps(tune)) / partSteps(tune))];

/** The notes that start on one step of a tune's song. Every note is a note of the chord of that moment, or of the written melody. */
export function notesAt(tune: Tune, step: number): TuneNote[] {
  const perChord = tune.shape.length;
  const total = partSteps(tune);
  const part = partAt(tune, step);
  const s = ((step % total) + total) % total;
  const c = Math.floor(s / perChord);
  const chord = tune.chords[c];
  const i = s % perChord;
  const lead = tune.lead === 'sine' ? 0.5 : 0.36;
  const out: TuneNote[] = [];
  const add = (midi: number, steps: number, gain: number, voice: TuneNote['voice'] = 'sine') => out.push({ freq: pitch(midi), length: tune.beat * steps, gain, voice });
  const bass = (every: number) => {
    if (i % every === 0) add(chord[0] - 12, every - 1, 0.55, 'triangle');
  };
  const melody = (gain: number) => {
    const m = tune.melody[s];
    if (!m) return 0;
    let held = 1;
    while (held < 8 && !tune.melody[(s + held) % total]) held++;
    add(m, held + 0.6, gain, tune.lead);
    return m;
  };
  const tick = () => out.push({ freq: 2400, length: 0.04, gain: 0.07, voice: 'triangle' });

  if (part === 'tune') {
    add(chord[tune.shape[i]], 2.2, 0.28);
    bass(tune.bassEvery);
    melody(lead);
  } else if (part === 'answer') {
    // The broken chord runs the other way, and a new tune answers on three notes of each chord.
    add(chord[tune.shape[perChord - 1 - i]], 2.2, 0.26);
    bass(tune.bassEvery);
    if (i % 3 === 0 && i < 7) add(chord[(c + i / 3 + 1) % chord.length] + 12, 3.4, lead * 0.9, tune.lead);
  } else if (part === 'sparkle') {
    add(chord[tune.shape[i]], 2.2, 0.26);
    if (i % 2 === 1) add(chord[tune.shape[i]] + 12, 1.2, 0.1);
    bass(Math.min(4, tune.bassEvery));
    melody(lead);
    if (i % 2 === 1) tick();
  } else if (part === 'quiet') {
    // No running notes: one long soft chord, and a slow tune of two notes.
    if (i === 0) for (const n of chord) add(n, perChord * 1.1, 0.11);
    bass(perChord);
    if (i % 4 === 0) add(chord[(c * 3 + i / 4) % chord.length] + 12, 4.6, lead * 0.75, tune.lead);
  } else if (part === 'duet') {
    add(chord[tune.shape[i]], 2.2, 0.26);
    bass(tune.bassEvery);
    const m = melody(lead);
    // A second voice under the melody: the nearest note of the chord at least a third below.
    if (m) {
      const under = [...chord, ...chord.map((n) => n + 12)].filter((n) => n <= m - 3).sort((x, y) => y - x)[0];
      if (under) add(under, 2.6, lead * 0.5, tune.lead);
    }
    if (i % 4 === 2) tick();
  } else {
    // The bridge: half the running notes, and a low voice walking through the chord.
    if (i % 2 === 0) add(chord[tune.shape[i]], 3, 0.24);
    bass(perChord);
    if (i === 2 || i === 5) add(chord[(c + i) % chord.length], 3.2, 0.25, 'triangle');
  }
  return out;
}

/** Which tune belongs to a screen. */
export function tuneFor(path: string): TuneName {
  if (path.startsWith('/mission') || path.startsWith('/workshop')) return 'mission';
  if (path.startsWith('/story') || path.startsWith('/adventures')) return 'story';
  if (path.startsWith('/world') || path.startsWith('/quest') || path.startsWith('/build')) return 'world';
  if (path.startsWith('/picture') || path.startsWith('/rain')) return 'rain';
  if (path.startsWith('/island') || path.startsWith('/play') || path.startsWith('/real')) return 'play';
  return 'map';
}
