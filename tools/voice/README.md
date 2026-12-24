# The recorded voice

Every line the game says aloud has a recording in English and Arabic: `assets/sounds/voice/<language>/<number>.mp3`.
`src/game/voiceLines.ts` lists the lines, `src/game/voiceFiles.ts` says which file belongs to which words, and
`tests/voiceLines.test.ts` fails when a line has none. A line without a recording is still read by the device's own voice.

Voices (ElevenLabs, model eleven_v4, made 24 December 2026):

- English: Lila, `NoOVOzCQFLOvtsMoNcdT`
- Arabic: Habibah, `w4LX7bK479eHGM1k15Em`

## When a sentence changes

1. Run `npx jest tests/voiceLines`: it names the lines without a recording.
2. Record the changed line with the same voice and save it over its old file (mono mp3, 48k), or record everything again
   in long takes, with `[long pause]` between the lines, and run `python3 tools/voice/cut.py <folder>` (see the top of that file).
3. Correct the words in `src/game/voiceFiles.ts` if you replaced one file by hand.
4. Listen to it. `node tools/voice.js` checks that the right file plays, not how it sounds.
