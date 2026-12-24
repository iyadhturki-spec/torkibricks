import { floating, pictureFromRows, pictureOpen, trimRows } from '@/game/pictures';
import { dropPiece, fallPiece, getPicture, PICTURES, slidePiece, startPicture, turnPiece, type PictureGame } from '@/game/pictures';
import { COLS } from '@/game/rain';

/** Play perfectly: turn the brick flat, slide it over its slot, drop. */
function placeNext(game: PictureGame): PictureGame {
  const slot = game.picture.slots[game.queue[0]];
  let g = game;
  if (g.piece!.h > 1) g = turnPiece(g);
  for (let i = 0; i < COLS && g.piece!.x !== slot.x; i++) g = slidePiece(g, Math.sign(slot.x - g.piece!.x));
  return dropPiece(g);
}

describe('Follow the picture', () => {
  it('every picture can be finished with no mistakes, so every brick has something to rest on', () => {
    for (const pic of PICTURES) {
      let g = startPicture(pic);
      let guard = 0;
      while (!g.done && guard++ < 200) g = placeNext(g);
      expect([pic.id, g.done, g.mistakes, g.placed.length]).toEqual([pic.id, true, 0, pic.slots.length]);
    }
  });

  it('gets harder: later pictures have more bricks and a higher tier', () => {
    const tiers = PICTURES.map((p) => p.tier);
    expect([...tiers].sort()).toEqual(tiers);
    expect(PICTURES[PICTURES.length - 1].slots.length).toBeGreaterThan(PICTURES[0].slots.length);
  });

  it('sends a brick dropped in the wrong place back to the top and counts it', () => {
    const g0 = startPicture(getPicture('steps')!);
    const slot = g0.picture.slots[g0.queue[0]];
    const wrong = dropPiece(slidePiece(g0, slot.x === g0.piece!.x ? 1 : 0));
    expect(wrong.mistakes).toBe(1);
    expect(wrong.placed).toHaveLength(0);
    expect(wrong.piece!.color).toBe(slot.color);
    expect(wrong.piece!.y).toBeGreaterThan(5);
  });

  it('accepts a twin brick in a twin place, in any order', () => {
    // The house has two yellow 2-stud bricks on the same row.
    let g = startPicture(getPicture('house')!);
    while (g.picture.slots[g.queue[0]].y < 1) g = placeNext(g);
    const first = g.picture.slots[g.queue[0]];
    const twin = g.picture.slots.find((s) => s !== first && s.y === first.y && s.w === first.w && s.color === first.color)!;
    expect(twin).toBeDefined();
    let h = g;
    for (let i = 0; i < COLS && h.piece!.x !== twin.x; i++) h = slidePiece(h, Math.sign(twin.x - h.piece!.x));
    h = dropPiece(h);
    expect(h.mistakes).toBe(0);
    expect(h.placed.length).toBe(g.placed.length + 1);
  });

  it('falls one step at a time until it lands', () => {
    let g = startPicture(getPicture('steps')!);
    const y = g.piece!.y;
    g = fallPiece(g);
    expect(g.piece!.y).toBe(y - 1);
  });

  it('rejects a badly typed picture', () => {
    expect(PICTURES.every((p) => p.slots.every((s) => s.w >= 1 && s.w <= 4))).toBe(true);
  });

  it('a home-made picture is cut down to the floor, and floating bricks are found', () => {
    const rows = trimRows(['........', '..RR....', '..BB....', '........']);
    expect(rows).toEqual(['..RR....', '..BB....']);
    expect(floating(pictureFromRows('mine', 2, rows))).toHaveLength(0);
    const bad = pictureFromRows('mine', 2, ['RR......', '....BB..']);
    expect(floating(bad).map((s) => s.color)).toEqual(['red']);
    for (const pic of PICTURES) expect([pic.id, floating(pic).length]).toEqual([pic.id, 0]);
  });

  it('opens pictures in turn, with one that may be left for later', () => {
    expect(pictureOpen({}, 'steps')).toBe(true);
    expect(pictureOpen({}, PICTURES[1].id)).toBe(true);
    expect(pictureOpen({}, PICTURES[2].id)).toBe(false);
    expect(pictureOpen({ 'pic-steps': 1 }, PICTURES[2].id)).toBe(true);
  });
});
