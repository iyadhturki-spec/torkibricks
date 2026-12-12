import type { Brick } from '@/domain/challenges';
import { friendStarts, getQuest, LANDS, mirrored, pyramidLayers, QUESTS, rainbow, wallLength, wander, worldFriends } from '@/game/quests';

let n = 0;
const b = (x: number, y: number, z: number, w: number, d: number, color: Brick['color'] = 'red'): Brick => ({ id: `t${n++}`, x, y, z: z * 3, w, d, color });
const measure = (id: string, bricks: Brick[]) => getQuest(id)!.measure(bricks);
const rainbowColours = ['red', 'blue', 'yellow', 'green', 'orange', 'purple'] as const;

/** One build that wins each quest. */
const ANSWERS: Record<string, Brick[]> = {
  tower: [0, 1, 2, 3, 4, 5].map((z) => b(5, 5, z, 2, 2)),
  rainbow: rainbowColours.map((c, z) => b(5, 5, z, 2, 2, c)),
  wall: [0, 1, 2].flatMap((z) => [b(2, 5, z, 1, 4), b(6, 5, z, 1, 4)].map((k) => ({ ...k, w: 4, d: 1 }))),
  pyramid: [b(2, 2, 0, 2, 6), b(4, 2, 0, 2, 6), b(6, 2, 0, 2, 6), b(3, 3, 1, 2, 4), b(5, 3, 1, 2, 4), b(4, 4, 2, 2, 2), b(4, 4, 3, 1, 1)],
  // Four steps up to the top of the tower, each resting on the ones before.
  stairs: [b(6, 5, 0, 1, 2), b(5, 5, 0, 1, 2), b(5, 5, 1, 1, 2), b(4, 5, 0, 1, 2), b(4, 5, 1, 1, 2), b(4, 5, 2, 1, 2), b(3, 5, 0, 1, 2), b(3, 5, 1, 1, 2), b(3, 5, 2, 1, 2), b(3, 5, 3, 1, 2)],
  // Two posts two bricks high and a long brick across them, over Torki.
  roof: [b(4, 6, 0, 1, 1), b(4, 6, 1, 1, 1), b(8, 6, 0, 1, 1), b(8, 6, 1, 1, 1), { ...b(4, 6, 2, 6, 1), w: 6, d: 1 }].map((k, i) => (i === 4 ? { ...k, w: 5 } : k)),
  // A fence two high around a 3 by 3 yard.
  pen: [0, 1].flatMap((z) => [b(4, 4, z, 5, 1), b(4, 8, z, 5, 1), b(4, 5, z, 1, 3), b(8, 5, z, 1, 3)]),
  // Posts on both banks, a long brick across the canal on top of them, and the posts double as steps.
  bridge: [b(2, 5, 1, 2, 2), b(8, 5, 1, 2, 2), b(3, 5, 2, 6, 2)],
  mirror: [b(0, 0, 0, 6, 2, 'blue'), b(6, 0, 0, 6, 2, 'blue'), b(4, 4, 0, 2, 2, 'red'), b(6, 4, 0, 2, 2, 'red')],
  road: [0, 4].map((x) => ({ ...b(x + 2, 5, 0, 4, 1, 'grey'), kind: 'tile' as const })),
  house: [
    { ...b(4, 4, 0, 3, 1), kind: 'door' as const },
    { ...b(7, 4, 0, 2, 1), kind: 'window' as const },
    ...[4, 5, 6, 7].map((x) => ({ ...b(x, 4, 3, 1, 1), kind: 'slope' as const })),
  ],
  castle: Array.from({ length: 30 }, (_, i) => b((i % 6) * 2, Math.floor(i / 6) % 2 * 2, Math.floor(i / 12), 2, 2, rainbowColours[i % 4])).concat([b(0, 8, 3, 2, 2), b(0, 8, 4, 2, 2)]),
};

describe("builder's quests", () => {
  it.each(QUESTS.map((q) => q.id))('%s starts undone and is won by a build that has the form', (id) => {
    expect(measure(id, []).done).toBe(false);
    const p = measure(id, ANSWERS[id]);
    expect(p).toMatchObject({ done: true });
    expect(p.now).toBeLessThanOrEqual(p.goal);
  });

  it('counts progress on the way', () => {
    expect(measure('tower', ANSWERS.tower.slice(0, 3))).toEqual({ now: 3, goal: 6, done: false });
    expect(rainbow([b(0, 0, 0, 2, 2, 'red'), b(0, 0, 1, 2, 2, 'red'), b(0, 0, 2, 2, 2, 'blue')])).toBe(2);
    expect(wallLength([b(0, 0, 0, 1, 4), b(0, 0, 1, 1, 4), b(0, 0, 2, 1, 4)], 3)).toBe(4);
  });

  it('a pyramid needs every layer smaller than, and resting on, the one below', () => {
    const base = [b(2, 2, 0, 2, 6), b(4, 2, 0, 2, 6), b(6, 2, 0, 2, 6)];
    expect(pyramidLayers(base)).toBe(1);
    // Same size on top: a block, not a pyramid.
    expect(pyramidLayers([...base, b(2, 2, 1, 2, 6), b(4, 2, 1, 2, 6), b(6, 2, 1, 2, 6)])).toBe(1);
    expect(pyramidLayers([b(0, 0, 0, 2, 2)])).toBe(0);
  });

  it('the stairs need real steps: a tower beside the tower is no way up', () => {
    const p = measure('stairs', [0, 1, 2, 3].map((z) => b(3, 5, z, 1, 2)));
    expect(p.done).toBe(false);
  });

  it('a roof with no way out, a low fence and a fence with a gap do not count', () => {
    const boxed = [0, 1].flatMap((z) => [b(5, 5, z, 3, 1), b(5, 7, z, 3, 1), b(5, 6, z, 1, 1), b(7, 6, z, 1, 1)]).concat([b(5, 5, 2, 3, 3)]);
    expect(measure('roof', boxed).done).toBe(false);
    expect(measure('pen', ANSWERS.pen.slice(0, 4)).done).toBe(false);
    expect(measure('pen', ANSWERS.pen.filter((k) => !(k.x === 8 && k.w === 1))).done).toBe(false);
  });

  it('a road counts tiles in a straight line only, and a low roof is no roof', () => {
    expect(measure('road', [{ ...b(0, 0, 0, 4, 1), kind: 'tile' }, { ...b(0, 1, 0, 4, 1), kind: 'tile' }])).toMatchObject({ now: 4, done: false });
    expect(measure('road', [b(0, 0, 0, 4, 1), b(4, 0, 0, 4, 1)]).now).toBe(0);
    expect(measure('house', ANSWERS.house.map((k) => (k.kind === 'slope' ? { ...k, z: 3 } : k)))).toMatchObject({ now: 2, done: false });
  });

  it('the canal bridge must be reachable from both banks', () => {
    expect(measure('bridge', ANSWERS.bridge.slice(1)).done).toBe(false);
  });

  it('a mirror build must match in shape and colour', () => {
    expect(mirrored(ANSWERS.mirror)).toEqual({ matched: 32, total: 32 });
    expect(measure('mirror', [...ANSWERS.mirror.slice(0, 3), b(6, 4, 0, 2, 2, 'green')]).done).toBe(false);
  });
});

describe('own worlds', () => {
  it('Torki lives there, and one more friend moves in for every finished quest', () => {
    expect(worldFriends({})).toHaveLength(1);
    expect(worldFriends({ 'quest-tower': 3, 'quest-pen': 1 })).toHaveLength(3);
  });

  it('friends start on dry places and only wander to places they can stand', () => {
    for (const land of LANDS) {
      const starts = friendStarts(land, [], 13);
      expect(starts).toHaveLength(13);
      const wet = new Set(land.water.map((s) => `${s.x},${s.y}`));
      for (const s of starts) expect(s.layer > 0 || !wet.has(`${s.x},${s.y}`)).toBe(true);
      for (let i = 0; i < 20; i++) {
        const next = wander(land, [], starts[0], starts.slice(1), i / 20);
        expect(Math.abs(next.x - starts[0].x) + Math.abs(next.y - starts[0].y)).toBeLessThanOrEqual(1);
        expect(next.layer > 0 || !wet.has(`${next.x},${next.y}`)).toBe(true);
      }
    }
  });
});
