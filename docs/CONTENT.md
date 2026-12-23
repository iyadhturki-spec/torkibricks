# The content programme

Everything for the channel is made from this repository, with the game's own 3D bricks. Nothing is posted
from here: the owner approves each video and posts it.

| What | Where |
| --- | --- |
| The builds, piece by piece | `content/builds.ts` (checked by `tests/content.test.ts`) |
| Every word on screen, English and Arabic | `content/words.ts` |
| Titles, descriptions, tags, dates, voice lines | `content/posts.ts` |
| How a video looks and moves | `content/film.ts` |

Three series, each with its own colour: the 20-brick challenge (yellow, Sundays), What this build trains
(mint, Tuesdays), the blueprint puzzle (blue, Thursdays).

## Make them again

The scripts need `esbuild` and `playwright`. If esbuild is not in the project, install it in any folder and
name that folder: `export ESBUILD=/tmp/film`.

    node content/stills.js out/look firetruck:1.2,9      # look at a few moments first
    node content/render.js out/videos firetruck          # one video, both languages (2 to 4 minutes)
    node content/render.js out/videos                    # all twelve
    ONLY_SOUND=1 node content/render.js out/videos       # keep the pictures, mix the sound again
    node content/channel.js out/channel                  # banner, profile picture, playlist covers
    node content/cards.js out/cards                      # printable cards, one PDF for each language
    node content/review.js out/videos out/channel out/cards out/page   # the page the owner approves from

## A new video

Add the build to `builds.ts` in the order a hand can place it, its words to `words.ts`, its post to
`posts.ts`, and its id to `SETS` in `render.js`. Run `npx jest tests/content` before rendering: it proves
that the build goes together, holds as one piece, uses real sizes, and that a challenge has exactly 20 pieces.

## Rules

- Say "bricks". No brick maker's name in a title, description or tag.
- Say what a build practises, never that it treats or tests a child.
- No child on camera and no call to send in pictures of children.
- On YouTube the owner answers "made for kids" for each video. Those videos have no comments, so no video asks for one.
- Before the app is sold, check the licence of the music with the service it was made in.
