/**
 * Sounds in the phone and tablet app. The browser makes them live (sound.ts); here the same
 * recipes are played from small WAV files rendered by tools/render-sounds.js. The music is real
 * instrumental tracks, one .m4a for each part of the game.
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
  map: require('../../assets/sounds/music-map.m4a'),
  play: require('../../assets/sounds/music-play.m4a'),
  story: require('../../assets/sounds/music-story.m4a'),
  mission: require('../../assets/sounds/music-mission.m4a'),
  world: require('../../assets/sounds/music-world.m4a'),
  rain: require('../../assets/sounds/music-rain.m4a'),
} as const;

let musicOn = false;
let tune: TuneName = 'map';
let playing: TuneName | null = null;
let music: AudioPlayer | null = null;

export function setMusic(on: boolean) {
  musicOn = on;
  if (on) resumeMusic();
  else pauseMusic();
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
      music.volume = 0.22;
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
