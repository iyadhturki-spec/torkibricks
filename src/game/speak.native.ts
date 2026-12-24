/** Reads a line aloud on a phone or tablet: with the recorded voice when there is a recording, else with the device's own. */
import { type AudioPlayer, createAudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';

import { musicUnderVoice } from './sound';
import { spoken } from './spoken';
import { bestVoice } from './voice';
import { VOICE_FILES } from './voiceFiles';

export { bestVoice };

let now: AudioPlayer | null = null;

export function hush(): void {
  try {
    now?.pause();
    now?.remove();
  } catch {
    // It was already gone.
  }
  now = null;
  void Speech.stop();
  musicUnderVoice(false);
}

export function speak(line: string, language: string): void {
  try {
    hush();
    const text = spoken(line, language);
    const file = VOICE_FILES[language === 'ar' ? 'ar' : 'en'][text];
    if (file === undefined) {
      Speech.speak(text, { language: language === 'ar' ? 'ar-SA' : 'en-US', rate: 0.85, pitch: 1.1 });
      return;
    }
    const player = createAudioPlayer(file);
    now = player;
    musicUnderVoice(true);
    player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish && now === player) hush();
    });
    player.play();
  } catch {
    // Speech is a bonus; the words are always on screen.
  }
}
