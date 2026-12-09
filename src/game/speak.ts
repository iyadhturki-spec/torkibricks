/** Reads an instruction aloud where the device can (web for now; native speech comes with the store build). */
export function speak(text: string, language: string): void {
  try {
    const synth = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
    const Utterance = (globalThis as { SpeechSynthesisUtterance?: typeof SpeechSynthesisUtterance }).SpeechSynthesisUtterance;
    if (!synth || !Utterance) return;
    synth.cancel();
    const u = new Utterance(text);
    u.lang = language === 'ar' ? 'ar-SA' : 'en-US';
    u.rate = 0.9;
    synth.speak(u);
  } catch {
    // Speech is a bonus; the words are always on screen.
  }
}
