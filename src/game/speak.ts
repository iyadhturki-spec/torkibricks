/** Reads an instruction aloud in the browser. The phone and tablet app uses speak.native.ts. */

import { bestVoice } from './voice';

export { bestVoice };

export function speak(text: string, language: string): void {
  try {
    const synth = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
    const Utterance = (globalThis as { SpeechSynthesisUtterance?: typeof SpeechSynthesisUtterance }).SpeechSynthesisUtterance;
    if (!synth || !Utterance) return;
    synth.cancel();
    const u = new Utterance(text);
    u.lang = language === 'ar' ? 'ar-SA' : 'en-US';
    const voice = bestVoice(synth.getVoices(), language);
    if (voice) u.voice = voice;
    u.rate = 0.85;
    u.pitch = 1.1;
    synth.speak(u);
  } catch {
    // Speech is a bonus; the words are always on screen.
  }
}
