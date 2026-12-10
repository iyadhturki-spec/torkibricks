/** Reads an instruction aloud with the phone's or tablet's own voice. */
import * as Speech from 'expo-speech';

import { bestVoice } from './voice';

export { bestVoice };

export function speak(text: string, language: string): void {
  try {
    void Speech.stop();
    Speech.speak(text, { language: language === 'ar' ? 'ar-SA' : 'en-US', rate: 0.85, pitch: 1.1 });
  } catch {
    // Speech is a bonus; the words are always on screen.
  }
}
