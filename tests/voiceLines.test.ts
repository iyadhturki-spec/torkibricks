/** Every line the game says has its own recording, in both languages. A listed file that is missing fails the import itself. */
import { VOICE_FILES } from '@/game/voiceFiles';
import { voiceLines } from '@/game/voiceLines';
import { initI18n } from '@/i18n';
import i18n from 'i18next';

initI18n('en');

describe.each(['en', 'ar'] as const)('the recorded voice in %s', (language) => {
  const lines = voiceLines(i18n.getFixedT(language) as never, language);
  const files = VOICE_FILES[language];

  it('has a recording for every line', () => {
    expect(lines.filter((line) => files[line] === undefined)).toEqual([]);
  });

  it('keeps no recording that nothing says', () => {
    expect(Object.keys(files).filter((line) => !lines.includes(line))).toEqual([]);
  });

  it('never leaves a hole in a line', () => {
    expect(lines.filter((line) => /\{\{|undefined|game\./.test(line))).toEqual([]);
  });
});
