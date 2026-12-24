/**
 * Sounds in the phone and tablet app. The browser makes them live (sound.ts); here the same
 * recipes are played from small WAV files rendered by tools/render-sounds.js. The music is real
 * instrumental tracks, one .mp3 for each part of the game.
 */
import { type AudioPlayer, createAudioPlayer } from 'expo-audio';

import type { TuneName } from './tunes';

const FILES = {
  click: require('../../assets/sounds/click.wav'),
  unclick: require('../../assets/sounds/unclick.wav'),
  nope: require('../../assets/sounds/nope.wav'),
  cheer: require('../../assets/sounds/cheer.wav'),
  siren: require('../../assets/sounds/siren.wav'),
  splash: require('../../assets/sounds/splash.wav'),
  thud: require('../../assets/sounds/thud.wav'),
} as const;

let muted = false;
const players = new Map<keyof typeof FILES, AudioPlayer>();

function play(name: keyof typeof FILES) {
  if (muted) return;
  try {
    let player = players.get(name);
    if (!player) {
      player = createAudioPlayer(FILES[name]);
      players.set(name, player);
    }
    void player.seekTo(0);
    player.play();
  } catch {
    // Sound is a bonus.
  }
}

export function setMuted(value: boolean) {
  muted = value;
}
export const isMuted = () => muted;

export const click = () => play('click');
export const unclick = () => play('unclick');
export const nope = () => play('nope');
export const cheer = () => play('cheer');
export const siren = () => play('siren');
export const splash = () => play('splash');
export const thud = () => play('thud');

/* ---------- Background music ---------- */

const TUNE_FILES = {
  map: require('../../assets/sounds/music-map.mp3'),
  play: require('../../assets/sounds/music-play.mp3'),
  story: require('../../assets/sounds/music-story.mp3'),
  mission: require('../../assets/sounds/music-mission.mp3'),
  world: require('../../assets/sounds/music-world.mp3'),
  rain: require('../../assets/sounds/music-rain.mp3'),
} as const;

const MUSIC_VOLUME = 0.22;
/** While someone speaks, the music steps back. */
const UNDER_VOICE = 0.06;
let voiceOn = false;
let musicOn = false;
let tune: TuneName = 'map';
let playing: TuneName | null = null;
let music: AudioPlayer | null = null;

export function setMusic(on: boolean) {
  musicOn = on;
  if (on) resumeMusic();
  else pauseMusic();
}
export function musicUnderVoice(on: boolean) {
  voiceOn = on;
  try {
    if (music) music.volume = on ? UNDER_VOICE : MUSIC_VOLUME;
  } catch {
    // Music is a bonus.
  }
}
export const isMusicOn = () => musicOn;

export function pauseMusic() {
  try {
    music?.pause();
  } catch {
    // Music is a bonus.
  }
}

export function resumeMusic() {
  if (!musicOn) return;
  try {
    if (!music || playing !== tune) {
      music?.remove();
      music = createAudioPlayer(TUNE_FILES[tune]);
      music.loop = true;
      music.volume = voiceOn ? UNDER_VOICE : MUSIC_VOLUME;
      playing = tune;
    }
    music.play();
  } catch {
    // Music is a bonus.
  }
}

/** Change the tune for another part of the game. */
export function setTune(name: TuneName) {
  if (name === tune) return;
  tune = name;
  if (musicOn && music) resumeMusic();
}
