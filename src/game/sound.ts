/**
 * Sounds made on the spot with Web Audio, so there are no sound files to license or load.
 * The click is modelled on two hard plastic parts snapping together: a sharp tick, then a
 * short hollow knock. Native builds will use the same recipe through expo-audio.
 */
import { Asset } from 'expo-asset';

import type { TuneName } from './tunes';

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
 * Real instrumental tracks, one for each part of the game (the same files the phone app plays).
 * A track loops; changing part fades the old one out and starts the new one from its beginning.
 */
const TUNE_FILES: Record<TuneName, number> = {
  map: require('../../assets/sounds/music-map.mp3'),
  play: require('../../assets/sounds/music-play.mp3'),
  story: require('../../assets/sounds/music-story.mp3'),
  mission: require('../../assets/sounds/music-mission.mp3'),
  world: require('../../assets/sounds/music-world.mp3'),
  rain: require('../../assets/sounds/music-rain.mp3'),
};
const MUSIC_VOLUME = 0.32;
/** While someone speaks, the music steps back. */
const UNDER_VOICE = 0.08;
let voiceOn = false;
let tune: TuneName = 'map';
let musicOn = false;
let player: HTMLAudioElement | null = null;
let playing: TuneName | null = null;

function fadeOut(old: HTMLAudioElement) {
  let v = old.volume;
  const step = setInterval(() => {
    v -= 0.04;
    if (v <= 0) {
      clearInterval(step);
      old.pause();
      old.src = '';
    } else old.volume = v;
  }, 40);
}

/** Change the tune for another part of the game. */
export function setTune(name: TuneName) {
  if (name === tune) return;
  tune = name;
  if (musicOn && player && !player.paused) resumeMusic();
}

/** Whether music is wanted. It only really starts after the first touch, as browsers require. */
export function setMusic(on: boolean) {
  musicOn = on;
  if (on) resumeMusic();
  else pauseMusic();
}
export function musicUnderVoice(on: boolean) {
  voiceOn = on;
  if (player) player.volume = on ? UNDER_VOICE : MUSIC_VOLUME;
}
export const isMusicOn = () => musicOn;

export function pauseMusic() {
  try {
    player?.pause();
  } catch {
    // Music is a bonus.
  }
}

/** Call from a touch or click. Does nothing when music is switched off or already playing. */
export function resumeMusic() {
  if (!musicOn || typeof Audio === 'undefined') return;
  try {
    if (!player || playing !== tune) {
      if (player) fadeOut(player);
      // In the browser a sound file is already its own address; elsewhere it is looked up.
      const file: unknown = TUNE_FILES[tune];
      player = new Audio(typeof file === 'string' ? file : Asset.fromModule(file as number).uri);
      player.loop = true;
      player.volume = voiceOn ? UNDER_VOICE : MUSIC_VOLUME;
      playing = tune;
    }
    if (player.paused) void player.play().catch(() => undefined);
  } catch {
    // Music is a bonus.
  }
}
