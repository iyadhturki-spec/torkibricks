/** The nicest voice the device has for a language: a natural or enhanced one when there is one. */
export function bestVoice<V extends { lang: string; name: string }>(voices: V[], language: string): V | undefined {
  const want = language === 'ar' ? 'ar' : 'en';
  const mine = voices.filter((v) => v.lang.toLowerCase().startsWith(want));
  const home = language === 'ar' ? 'ar-sa' : 'en-us';
  const score = (v: V) => (/natural|neural|enhanced|premium|google/i.test(v.name) ? 2 : 0) + (v.lang.toLowerCase().replace('_', '-') === home ? 1 : 0);
  return mine.sort((a, b) => score(b) - score(a))[0];
}
