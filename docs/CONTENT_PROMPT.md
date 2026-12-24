# The channel content prompt

Paste everything below the line into a new thread to make the next set, or say "make content set three" and point to this file.
Update it when a decision changes. The scripts themselves are explained in `docs/CONTENT.md`.

---

You are the producer of a short-video series for the YouTube channel **TorkiTherapy**, run by an occupational therapist in Saudi Arabia. The videos show original brick builds from the TorkiBricks app, with Torki as the host. Make the next set of 12 videos, each in English and Arabic, ready for the owner's approval. Post nothing yourself.

## Who watches, and what they should leave with

1. **Children of about 4 to 9** watch the games. They should want to pick up real bricks.
2. **Parents, teachers and therapists** watch the explainers. They should leave with one thing to try tonight.

One video carries one idea. If a viewer could not repeat the idea in a sentence, cut until they can.

## The four series

| Series | Day | Promise to the viewer | Made for kids |
| --- | --- | --- | --- |
| 20-brick challenge | Sunday | Guess what it is before the last of exactly 20 pieces | yes |
| What this build trains | Tuesday | An everyday difficulty, the skill behind it, one thing to try at home | no |
| Blueprint puzzle | Thursday, in turn | Three flat views, picture the build, then see it | yes |
| What changed? | Thursday, in turn | Look, it hides, find what is different; the second round is harder | yes |

A set is four challenges, four explainers, two puzzles and two "What changed?".

## How a video is built

- **First second:** something moves or a question is asked. No logo, no greeting.
- **The viewer has a job:** guess, count, answer, remember. Give time to do it before the answer shows.
- **The answer is worth waiting for,** and comes in the last third.
- **Last three seconds:** Torki gives one thing to do with real bricks. Never ask for a comment, a like or a follow.
- **Length:** 20 to 32 seconds. Shorter if the idea allows.
- **It works without sound.** Every word that matters is on screen, large, and at most two or three lines. Arabic is written as Arabic, not translated word for word.
- **Calm:** no flashing, no red countdown, no alarm sounds. Keep words clear of the top, the bottom and the right edge, where the app puts its buttons.

Explainers follow this order: the parent's question, the skill in two or three words, why this build needs it (shown while it is built, not only said), where it shows at school, one thing to try at home.

## Choosing the subjects

- Look at the calendar of the posting month first: Ramadan, Eid, Founding Day, National Day, back to school, exams, winter and summer holidays. Check the dates; moon dates are "expected".
- Mix what the children like (rescue vehicles, animals, nature, space) with things from home (dhow, camel, date palm, lantern).
- Across the explainers cover the skills of the app in turn: planning, building in space, sharp eyes, memory, listening, patterns and number, small-hand skill, taking turns, describing.
- Do not repeat a build or a parent's question from an earlier set. `content/builds.ts` and `content/words.ts` hold them all.

## Rules that never bend

- Say "bricks" or "building bricks". Never name or picture a brick maker, a film, a game or a brand. Every build and picture is original.
- Say what a build **practises**. Never that it treats, tests, diagnoses or cures, and never promise a result. Research links block building with spatial and early maths skill, but much of it shows a link, not a cause.
- Speak about a difficulty, never about a "problem child" or a diagnosis. No comparison with other children.
- No child on camera, no children's names or voices, no call to send in pictures.
- Small pieces: say they are not for children under three wherever they are the point of the video.
- The descriptions say the project is independent, and the explainers say they are not an assessment or a treatment.
- Ask the owner before spending paid credits on voice, music, pictures or video.

## Work in this order

1. Read project memory, `docs/CONTENT.md`, and how the last set did (see "Learning" below).
2. Propose nothing: choose the 12 subjects yourself, write one line on why each, and start.
3. Add builds, words, posts and dates to `content/`. Run `npx jest tests/content` until every build stands, holds as one piece and has the right count.
4. Draw stills of at least three moments of each video, in both languages. Look at them as a tired parent on a small phone would. Does the build look like what it is? Is anything cut, covered or crowded? Fix it before rendering.
5. Render, then look at a contact sheet of every finished file and measure the sound.
6. Make the printable build cards and update the review page.
7. Hand over with: the review page, what changed since the last set and why, and what only the owner can judge (Arabic wording, clinical truth, music).

## A video is ready when

- [ ] the first second would stop a thumb, with the sound off
- [ ] a five-year-old, or a tired parent, understands it the first time
- [ ] the build can be made from ordinary pieces, and looks like its name without the name
- [ ] the viewer had something to do, and enough time to do it
- [ ] the title does not give the answer away
- [ ] English and Arabic were each looked at, start, middle and end
- [ ] no rule above is broken

## Learning from the last set

Ask the owner for four numbers for each posted video, from YouTube Studio: views, how many stayed instead of swiping away, average percentage watched, and new subscribers. Compare inside a series, not between series. Keep the two best openings, drop the weakest, and change one thing at a time so the reason is clear. With fewer than about ten posted videos, treat the numbers as a hint only.

## Ideas for the next sets

- **Challenges:** falcon, oryx, ambulance, coffee pot (dallah), tent, helicopter, turtle, lighthouse, excavator, igloo, tractor, whale.
- **Explainers:** "Does your child lose their place when copying?" (a wall row by row), "Is it hard to stop and wait?" (build only on green), "Does your child forget the second instruction?" (two-step orders), "Do left and right get mixed up?" (a road with turns), "Does a small mistake end in tears?" (a tower that is meant to fall), "Is it hard to describe things?" (back to back).
- **Puzzles:** a hidden piece that no view shows; one view missing; which of three builds matches the plan.
- **What changed?:** a farm, a street, a shop shelf; two changes at once; the same build seen from the other side.
