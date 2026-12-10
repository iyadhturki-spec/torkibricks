/** Reads an instruction aloud where the device can (web for now; native speech comes with the store build). */

/** The nicest voice the device has for a language: a natural or enhanced one when there is one. */
export function bestVoice<V extends { lang: string; name: string }>(voices: V[], language: string): V | undefined {
  const want = language === 'ar' ? 'ar' : 'en';
  const mine = voices.filter((v) => v.lang.toLowerCase().startsWith(want));
  const home = language === 'ar' ? 'ar-sa' : 'en-us';
  const score = (v: V) => (/natural|neural|enhanced|premium|google/i.test(v.name) ? 2 : 0) + (v.lang.toLowerCase().replace('_', '-') === home ? 1 : 0);
  return mine.sort((a, b) => score(b) - score(a))[0];
}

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
