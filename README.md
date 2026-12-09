# TorkiBricks (working title)

A brick game a child opens and plays alone: Brick Islands. Each island has a big model to
finish, and each short game won adds one brick. Every game trains one skill (copying a model,
visual memory, spotting differences, counting, position words, patterns), graded in small steps.
Not affiliated with any brick maker.

Status: playable preview in a browser (two islands, 24 levels, a weekly timed challenge).
Game code is in `src/game` (levels are data in `src/game/levels.ts`), screens in `src/app/index.tsx`,
`src/app/island`, `src/app/play`, `src/app/skills.tsx`. `tools/play.js` plays it in headless Chrome.

The earlier facilitator-led club version (below) is still in the code under `/club` but is on hold:
the owner found it too complicated and wants solo play.

## What it does today

- Grown-up PIN, builders (nickname, Brickling avatar, age band, guardian consent), groups of 3 or 4
- Six-part session: Hello, Plan, Build, Create, Tidy up, Goodbye
- Build phase: job cards, step-by-step plan only the Engineer may see, automatic job swaps
- One-tap notes on what a child did and how much help it took, with undo
- End-of-session review, progress per builder (trends only after three sessions), level by peer vote
- Word board for colour, size and position words
- English and Arabic (right to left), ten original brick models drawn from data
- All records stay on the device; deleting a builder deletes their records

## Run it

    npm install
    npx expo start --web     # browser
    npm test                 # unit tests
    npm run typecheck
    npm run export:web       # static web build into dist/

`tools/shoot.js` clicks through the whole flow in headless Chrome and saves screenshots.
`tools/mkpreview.py dist out` makes the web build work when hosted in a sub-folder.

## Layout

- `src/domain` rules with no UI: job rotation, session phases, observations, models, isometric drawing
- `src/data` storage (SQLite + SQLCipher on devices, localStorage on web) and PIN hashing
- `src/state` the app store
- `src/design` tokens, components, Brickling and brick art
- `src/features`, `src/app` screens (Expo Router)
- `src/i18n` English and Arabic text

## Not done yet

- Encrypted storage is written but has never run on a real phone or tablet
- Each child's own device joining by QR (needs a small relay server)
- Store builds (EAS), icons and store listing, subscription
- Academic Track (maths with bricks) is phase 2
