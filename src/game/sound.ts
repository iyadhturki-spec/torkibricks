/**
 * Sounds made on the spot with Web Audio, so there are no sound files to license or load.
 * The click is modelled on two hard plastic parts snapping together: a sharp tick, then a
 * short hollow knock. Native builds will use the same recipe through expo-audio.
 */
import { notesAt, TUNES, type TuneName } from './tunes';

type Ctx = AudioContext;
let ctx: Ctx | null = null;
let muted = false;

function audio(): Ctx | null {
  try {
    const Maker =
      (globalThis as { AudioContext?: typeof AudioContext }).AudioContext ??
      (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Maker) return null;
    ctx = ctx ?? new Maker();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function setMuted(value: boolean) {
  muted = value;
}
export const isMuted = () => muted;

function noise(c: Ctx, at: number, length: number, band: number, gain: number) {
  const frames = Math.floor(c.sampleRate * length);
  const buffer = c.createBuffer(1, frames, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames) ** 2;
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = band;
  filter.Q.value = 1.4;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(c.destination);
  src.start(at);
}

function tone(c: Ctx, at: number, from: number, to: number, length: number, gain: number, type: OscillatorType = 'sine') {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + length);
  const g = c.createGain();
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  o.connect(g).connect(c.destination);
  o.start(at);
  o.stop(at + length + 0.02);
}

function play(make: (c: Ctx, now: number) => void) {
  if (muted) return;
  const c = audio();
  if (!c) return;
  try {
    make(c, c.currentTime + 0.005);
  } catch {
    // Sound is a bonus.
  }
}

/** A brick locking onto studs. */
export const click = () =>
  play((c, t) => {
    noise(c, t, 0.018, 4200, 0.9);
    tone(c, t, 2300, 1500, 0.025, 0.25, 'square');
    noise(c, t + 0.022, 0.05, 1100, 0.7);
    tone(c, t + 0.022, 520, 300, 0.07, 0.35);
  });

/** A brick coming off. */
export const unclick = () =>
  play((c, t) => {
    noise(c, t, 0.03, 1800, 0.5);
    tone(c, t, 380, 620, 0.05, 0.2);
  });

/** A soft "not there". */
export const nope = () => play((c, t) => tone(c, t, 220, 160, 0.12, 0.2, 'triangle'));

/** A layer or a level done. */
export const cheer = () =>
  play((c, t) => {
    [523, 659, 784, 1047].forEach((f, i) => tone(c, t + i * 0.09, f, f, 0.22, 0.22, 'triangle'));
  });

/** A helper is on the way: two friendly siren notes. */
export const siren = () =>
  play((c, t) => {
    [660, 880, 660, 880].forEach((f, i) => tone(c, t + i * 0.16, f, f, 0.15, 0.16, 'triangle'));
  });

/** Water on fire. */
export const splash = () =>
  play((c, t) => {
    noise(c, t, 0.35, 2600, 0.5);
    tone(c, t + 0.05, 900, 300, 0.3, 0.12);
  });

/** Something heavy rolls away. */
export const thud = () =>
  play((c, t) => {
    tone(c, t, 140, 55, 0.35, 0.4);
    noise(c, t, 0.12, 500, 0.6);
  });

/* ---------- Background music ---------- */

/**
 * Tunes made on the spot, like the other sounds. Every part of the game has its own (tunes.ts):
 * a broken chord, a quiet bass note and a melody, played on soft voices so it never feels busy.
 */
let tune: TuneName = 'map';
let musicOn = false;
let musicTimer: ReturnType<typeof setInterval> | null = null;
let musicStep = 0;
let musicAt = 0;
let musicGain: GainNode | null = null;

function musicNote(c: Ctx, out: GainNode, at: number, freq: number, length: number, gain: number, type: OscillatorType) {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(gain, at + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + length + 0.05);
}

function schedule() {
  const c = ctx;
  if (!c || !musicGain) return;
  if (musicAt < c.currentTime) musicAt = c.currentTime + 0.05;
  // Keep about a second of notes queued; the timer tops it up.
  const now = TUNES[tune];
  while (musicAt < c.currentTime + 0.9) {
    for (const n of notesAt(now, musicStep)) musicNote(c, musicGain, musicAt, n.freq, n.length, n.gain, n.voice);
    musicStep++;
    musicAt += now.beat;
  }
}

/** Change the tune: the old one fades out and the new one starts from its beginning. */
export function setTune(name: TuneName) {
  if (name === tune) return;
  tune = name;
  musicStep = 0;
  if (!ctx || !musicGain || !musicTimer) return;
  // The notes already queued belong to the old tune: let them fade, and start the new one on a fresh line.
  const old = musicGain;
  old.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
  setTimeout(() => old.disconnect(), 1500);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0;
  musicGain.connect(ctx.destination);
  musicGain.gain.setTargetAtTime(0.05, ctx.currentTime + 0.25, 0.4);
  musicAt = ctx.currentTime + 0.3;
  schedule();
}

/** Whether music is wanted. It only really starts after the first touch, as browsers require. */
export function setMusic(on: boolean) {
  musicOn = on;
  if (on) resumeMusic();
  else pauseMusic();
}
export const isMusicOn = () => musicOn;

export function pauseMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
  if (musicGain && ctx) musicGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
}

/** Call from a touch or click. Does nothing when music is switched off or already playing. */
export function resumeMusic() {
  if (!musicOn || musicTimer) return;
  const c = audio();
  if (!c) return;
  try {
    if (!musicGain) {
      musicGain = c.createGain();
      musicGain.gain.value = 0;
      musicGain.connect(c.destination);
    }
    musicGain.gain.setTargetAtTime(0.05, c.currentTime, 0.6);
    schedule();
    musicTimer = setInterval(schedule, 400);
  } catch {
    // Music is a bonus.
  }
}
