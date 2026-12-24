# TorkiBricks

A 3D brick game a child opens and plays alone, in English and Arabic, on phones, tablets and in a browser.
Made by an occupational therapist. No ads, no accounts, nothing leaves the device. Not affiliated with any brick maker.

## What is inside

| Part | Screen | Data and rules |
|---|---|---|
| Build with Torki: 13 big models, piece by piece | `/build` | `src/game/bigbuilds.ts`, `guide.ts` |
| My worlds: six big lands, building tasks, ground tools, cars, night | `/world` | `quests.ts`, `ground.ts`, `shelf.ts` |
| Adventures: five story worlds and seven rescue missions | `/adventures` | `story.ts`, `missions.ts` |
| Puzzle islands: 72 short games | `/islands` | `levels.ts`, `engine.ts` |
| Brick rain: pictures from falling bricks | `/pictures`, `/rain` | `pictures.ts`, `rain.ts` |
| Workshop: harder challenges and a mission maker | `/workshop` | `workshop.ts`, `editor.ts` |
| Real bricks: cards to build at home | `/real` | `src/domain/challenges.ts` |
| Stickers, and the grown-ups corner behind a sum | `/stickers`, `/skills`, `/report`, `/share`, `/privacy` | `progress.ts`, `codes.ts` |

`src/game/next.ts` chooses what the first screen offers next. `src/game/open.ts` says what is open: one place may be left unwon.
The 3D table is `src/game/three/scene.ts`; on phones it runs inside a web view (`Table3DDom.tsx`).
The voice: `tools/voice/README.md`. The older club version for groups is still at `/club`, on hold.

## Run it

    npm install
    npx expo start --web     # browser
    npm test                 # unit tests
    npm run typecheck
    npm run build:web        # web version into dist/, ready for offline play

- `docs/TEST_BUILD.md`: the Android test file. `docs/WEB.md`: putting the web version online.
- `docs/store/`: store text, pictures, privacy policy and the list of what is left before release.
- `tools/*.js` play the game in headless Chrome against `dist/` served on port 4173. Each prints `no errors` when all is well.
- `tools/storepics.js` takes the store pictures again. `tools/mkpreview.py dist out` makes a copy that works in a sub-folder.

## Not done yet

- A test with children, and on an iPhone or iPad
- The store key, the store page and Google's closed test (see `docs/store/CHECKLIST.md`)
- Encrypted storage for the club version has never run on a real device
