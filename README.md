# TorkiBricks (working title)

A facilitator app for brick-building social skills clubs, for therapists, teachers and parents.
Children build a model together in three jobs (Engineer, Parts Supplier, Builder) and swap jobs
as they go. The app works with any building bricks and is not affiliated with any brick maker.

Status: first working version. Runs in a browser; phone and tablet builds not yet made.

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
