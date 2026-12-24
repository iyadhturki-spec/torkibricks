/** Reads a line aloud in the browser: with the recorded voice when there is a recording, else with the device's own. The phone and tablet app uses speak.native.ts. */
import { Asset } from 'expo-asset';

import { musicUnderVoice } from './sound';
import { spoken } from './spoken';
import { bestVoice } from './voice';
import { VOICE_FILES } from './voiceFiles';

export { bestVoice };

let now: HTMLAudioElement | null = null;

export function hush(): void {
  now?.pause();
  now = null;
  (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis?.cancel();
  musicUnderVoice(false);
}

export function speak(line: string, language: string): void {
  try {
    hush();
    const text = spoken(line, language);
    const file: unknown = VOICE_FILES[language === 'ar' ? 'ar' : 'en'][text];
    if (file === undefined || typeof Audio === 'undefined') return speakByDevice(text, language);
    const player = new Audio(typeof file === 'string' ? file : Asset.fromModule(file as number).uri);
    now = player;
    musicUnderVoice(true);
    player.onended = () => {
      if (now === player) hush();
    };
    player.onerror = () => {
      if (now !== player) return;
      hush();
      speakByDevice(text, language);
    };
    // Browsers hold sound back until the first touch; then nobody hears it and the music goes on.
    void player.play().catch(() => {
      if (now === player) hush();
    });
  } catch {
    // Speech is a bonus; the words are always on screen.
  }
}

function speakByDevice(text: string, language: string): void {
  const synth = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
  const Utterance = (globalThis as { SpeechSynthesisUtterance?: typeof SpeechSynthesisUtterance }).SpeechSynthesisUtterance;
  if (!synth || !Utterance) return;
  const u = new Utterance(text);
  u.lang = language === 'ar' ? 'ar-SA' : 'en-US';
  const voice = bestVoice(synth.getVoices(), language);
  if (voice) u.voice = voice;
  u.rate = 0.85;
  u.pitch = 1.1;
  synth.speak(u);
}
