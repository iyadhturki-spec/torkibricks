/** How many kind words there are for a win, one after the other. */
export const PRAISE = 6;

/** How a line on the screen is said aloud: sums are read as words, not as signs. */
export function spoken(text: string, language: string): string {
  const words =
    language === 'ar'
      ? { plus: 'زائد', minus: 'ناقص', times: 'ضرب', equals: 'يساوي', what: 'كم' }
      : { plus: 'plus', minus: 'minus', times: 'times', equals: 'equals', what: 'what' };
  if (!/[+−×=]/.test(text)) return text;
  const said = text
    .replace(/\+ [?؟] =/, `+ ${words.what} =`)
    .replace(/− [?؟] =/, `− ${words.what} =`)
    .replace(/= ([?؟])/, `= ${words.what}$1`)
    .replace(/\+/g, words.plus)
    .replace(/−/g, words.minus)
    .replace(/×/g, words.times)
    .replace(/=/g, words.equals)
    .replace(/\s+/g, ' ')
    .trim();
  return /[?؟.!]$/.test(said) ? said : `${said}${language === 'ar' ? '؟' : '?'}`;
}
