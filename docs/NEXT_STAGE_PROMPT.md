# TorkiBricks: build prompt for the next stage

You are continuing TorkiBricks, an original brick-building game for children made by an occupational therapist. Read `CLAUDE.md`, `docs/BUILD_PROMPT.md` and this file before changing anything. The repository is the source of truth; `main` must always pass `npm test` and `npm run typecheck`, and both `expo export -p web` and `expo export -p android` must bundle.

## Goal of this stage

Turn the game from a set of short games into a building system that also serves skilled builders and gives its owner material for videos. Work through the phases in order. Finish, test, publish the preview and push after each phase before starting the next.

## Rules that never change

- Everything is original. Never use the LEGO name, logo, minifigure, set designs, or the names, characters or look of any other brick or block game. In the app say "bricks".
- Children's privacy: no ads, no analytics, no account, no photos, no names; everything stays on the device. Anything that leaves the device is started by an adult behind the grown-ups gate and contains bricks only.
- No pretend purchases. A mistake costs a retry, never a punishment.
- English and Arabic for every string; left and right pictures are never mirrored.
- Rules live in pure, tested functions (`src/game`, `src/domain`); the 3D scene only draws what they decide.
- The browser version and the phone version are one codebase and both stay supported.
- Explain choices to the owner in plain words. Say honestly what was checked by script and what no person has tried.

## Phase 1: parts catalogue

1. Change heights from whole bricks to plate units (a brick is 3). Convert every model, story scene, mission and quest by multiplying heights by 3, and migrate saved builds on load. Characters still climb one brick per hop.
2. Add a `kind` to every piece: brick, plate, tile, slope, round, arch, wall element (panel, window, door, fence), baseplate, and a plate with one centred stud. Slopes, arches and wall elements have a facing direction.
3. Write the stacking rules as pure functions with tests: nothing attaches on a tile or a slope face; an arch needs support at both ends; a wall element is one stud thick; round pieces stack like square ones.
4. Draw each piece in three.js with studs on top and tubes underneath. Add six see-through colours and bring the palette to 24, checked for colour-blind contrast.
5. Replace the single row of sizes with a piece drawer with tabs by type. It must work at 390 px wide and in Arabic.
6. Add the lesson "How bricks hold": the child tests which pieces grip.

Done when: every old level, scene, mission and quest still has a passing winning build; new rule tests pass; an old saved build opens unchanged.

## Phase 2: bigger world

1. Make the plate size a property of the table, not a constant. Lessons and missions keep 12 by 12; worlds use 32 by 32.
2. Add travel (two-finger drag, pinch, home button, mini map), ground tools (grass, sand, snow, road, water, raise and lower), hand-placed friends and vehicles, a side table with a shelf of the child's own models that can be stamped into the world, day and night, a photo button, and six saved worlds.
3. Draw pieces of one shape and colour in batches (instanced meshes). A 1,500-piece world must stay smooth at phone size in the test browser.

Done when: save and reload gives the same world; the performance check passes; phone-size and Arabic checks pass.

## Phase 3: Master Builder track

1. Build nine scenario types as data with pure checkers: blueprint (three flat views), budget build, strong build (load and wobble test), machines (switches, lifts, moving platforms, see-saws), relay rescue (two or three characters with different abilities and moving dangers), memory master, pattern and symmetry, write the steps, and a mission editor.
2. About 30 scenarios at three levels (Builder, Expert, Master), told as chapters of "Torki's workshop", each chapter ending in a larger event. Suggest a level from recent results; never lock a harder one.
3. The mission editor only lets a mission be shared after the solver proves it can be won.

Done when: every scenario has a tested winning build and a tested near miss.

## Phase 4: build replay and share codes

1. Record the order of every placed piece. Add a replay player and export a 10 to 20 second vertical video with the mode's tune, saved to the device.
2. Encode a build or a mission as a short code and a QR picture; loading a code rebuilds it exactly. Codes hold pieces only.
3. Put export and codes behind the grown-ups gate.

Done when: a code round-trips exactly in tests; export works in the browser and in the Android bundle.

## Phase 5: content programme

Prepare, for the owner's approval, the channel look and 12 ready videos: four each of the 20-brick challenge, "What this build trains" and the blueprint puzzle, plus printable build cards. Follow the naming rules above in every title, description and tag. Post nothing without the owner's yes.

## How to work

- Start each session by reading project memory and the last commits.
- Keep a visible checklist and update it as each step completes.
- After each phase: run all tests, the browser check scripts in `tools/`, rebuild and publish the preview, commit, push to `main`, and save what a later session needs to project memory.
- Ask before spending the owner's paid credits (art, voice, video tools).
- If a rule in this prompt conflicts with something the owner says later, the owner wins; update this file.
