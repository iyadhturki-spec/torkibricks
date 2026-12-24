# Notes for Claude Code

- The owner is an occupational therapist, not a developer. Explain choices in plain words.
- Never use the LEGO name or artwork in the app, code or store text. Say "bricks" / "brick-based".
- Clinical model: three jobs (engineer, supplier, builder) plus optional `leader` for groups of four.
  Jobs rotate at equal step blocks. Do not invent roles or rules; they follow the source book.
- Children's data: nicknames only, no photos, no analytics, no ads, records stay on the device.
  `startSession` must refuse a builder without guardian consent.
- Child-facing screens stay minimal: big targets, few words, no timers that count down in red, no sounds by default.
- Every string goes through `src/i18n` in both `en.ts` and `ar.ts`; `tests/i18n.test.ts` checks the keys match.
- RTL: use `useT().rtl` and the `Txt` component. Left/right position pictures are never mirrored.
- Design: use `src/design` tokens and the `Chunky` slab; no stock icon packs, no gradients, no emoji as art.
- Keep rules in `src/domain` free of React so they stay testable.
- Before finishing: `npm test`, `npm run typecheck`. Installing packages here needs `EXPO_OFFLINE=1 npx expo install`.
- Spoken lines are recordings. After changing a goal, praise line or listening question in either language, run
  `npx jest tests/voiceLines` and follow `tools/voice/README.md`.
- The first screen has one "next" card and eight doors. New content goes behind a door, not on the first screen.
- Anything that leaves the game (codes, reports, links) sits behind `AdultGate`.
