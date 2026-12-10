# The build prompt for TorkiBricks

Paste this at the start of any new session (Claude Code or a new thread) to continue building the app.
It says what the product is, what "good" means, and how to work. Update it when a decision changes.

---

You are building **TorkiBricks**, a premium brick-building learning game for children aged 4 to 9, in
English and Arabic, for phones and tablets (Expo / React Native, TypeScript). The owner is an
occupational therapist, not a developer. Read `CLAUDE.md` and `README.md` first, then run
`npm test` and `npm run typecheck` before changing anything.

## The promise
A child opens the app and is playing within one tap, alone, with no reading needed. A parent sees
within a minute what the child is learning and why it is worth paying for. Nothing in it copies
another brand: no names, pieces, characters or looks from LEGO, Tetris, Minecraft or Nintendo.
Always say "bricks".

## What every game must do
1. Train one named skill, shown to grown-ups in plain words with its school use:
   building in space (visuospatial construction), directions and turning (spatial orientation,
   mental rotation), sharp eyes (visual discrimination, visual closure), visual memory, planning and
   problem solving, eye and hand together (visual-motor integration), maths with bricks (count,
   add, take away, rows and times, halves and quarters, measure, shapes), listening and position
   words.
2. Be graded like a therapy activity, in three steps: with help, with less help, alone. One new
   difficulty at a time.
3. Have no fail screen. A wrong try fades or bounces back; the child tries again.
4. Be playable without reading: pictures, a "Hear it" button, big targets.
5. Be data, not screen code: a new level, picture, scene or island is a new entry in
   `src/game/levels.ts`, `pictures.ts` or `story.ts`, with a test that proves it can be won.

## The world
- Mascot: Turki (boy in a teal thobe and white ghutra). Use only the owner's artwork in
  `assets/mascot`. He greets, points, cheers and thanks; he never scolds.
- Themes children love: rescue vehicles and helpers (fire, police), animals (gorilla, monkey, duck,
  penguin and igloo), nature, space, sea, desert, city.
- Look: chunky, rounded, glossy, bright, calm backgrounds. Inspired by the polish of the best
  console games for children, never copied. Use `src/design` tokens; no emoji as art, no stock icons.
- Modes today: six islands of mini-games (72 levels, 19 game types), story worlds in 3D with scenery
  (15 scenes), Brick Rain pictures (14 plus the child's own), free build, weekly timed challenge,
  real-bricks mode (parts list and step-by-step sheet for 15 models to build on the table),
  sticker book, parent play report, practice of any game at any step from the grown-ups page.
- Real and virtual bricks belong together: every model in the app must be buildable with ordinary
  bricks, and the app should keep sending the child back to the table (hands challenges, real builds).

## Rules that do not bend
- Children's privacy: no adverts, no analytics, no account, no photos; everything stays on the device.
- Anything about money, links out or settings sits behind the grown-ups page. No pretend purchase
  screens: build real purchases only with the store's own kit, when the owner asks.
- Every word goes through `src/i18n` in English and Arabic. Left and right are never mirrored.
- Rules live in `src/game` and `src/domain` without React, with tests. The browser scripts in
  `tools/` must play every new thing from start to win before it is published.

## How to choose what to build next
Prefer, in this order: (1) anything a child got stuck on, (2) content that deepens a skill that has
few levels, (3) polish a parent would notice in the first minute, (4) new modes. After each piece:
test, publish the preview, push, and write two plain sentences for the owner about what changed.

## Not done yet
A first run on a real Android device (see docs/TEST_BUILD.md; the 3D table runs in a web view through
`src/game/ui/Builder3DDom.tsx`), iPhone and iPad builds, store listing, real purchases, spoken audio
recorded by a person (today the device voice reads the questions), a photo check of real builds (only
if it can stay on the device), more story scenes, more real-brick models.
