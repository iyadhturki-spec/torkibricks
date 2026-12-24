import { BUILDS, CHANGES, changed, type BuildId, type ChangeId } from '../content/builds';
import { CHIPS, SETS } from '../content/words';
import { POSTS } from '../content/posts';
import { collides, fills, holds } from '@/game/build3d';
import { KIND_SIZES } from '@/game/catalogue';
import { hasStuds, heightOf, topOf, type Brick } from '@/domain/challenges';
import { fourWay, views } from '@/game/workshop';

const after = (Object.keys(CHANGES) as ChangeId[]).flatMap((id) => ([0, 1] as const).map((r): [string, Brick[]] => [`${id} after change ${r + 1}`, changed(id, r)]));
const all: [string, Brick[]][] = [...Object.entries(BUILDS), ...after];

/** Studs where the top of one piece meets a foot of another. */
function gripped(a: Brick, b: Brick): boolean {
  const [low, high] = a.z < b.z ? [a, b] : [b, a];
  if (topOf(low) !== high.z || !hasStuds(low)) return false;
  return fills(high).some((f) => f.from === high.z && f.x >= low.x && f.x < low.x + low.w && f.y >= low.y && f.y < low.y + low.d);
}

describe('content builds', () => {
  test.each(all)('%s goes together piece by piece, by hand from above', (_, bricks) => {
    bricks.forEach((b, i) => {
      const there = bricks.slice(0, i);
      expect({ id: b.id, ok: !collides(there, b) }).toEqual({ id: b.id, ok: true });
      expect({ id: b.id, ok: holds(there, b) }).toEqual({ id: b.id, ok: true });
      const covered = there.some((o) => o.z >= b.z + heightOf(b) && fills(o).some((f) => f.x >= b.x && f.x < b.x + b.w && f.y >= b.y && f.y < b.y + b.d));
      expect({ id: b.id, covered }).toEqual({ id: b.id, covered: false });
    });
  });

  test.each(all)('%s holds together as one piece', (_, bricks) => {
    const seen = new Set([bricks[0].id]);
    for (let grew = true; grew; ) {
      grew = false;
      for (const b of bricks) {
        if (!seen.has(b.id) && bricks.some((o) => seen.has(o.id) && gripped(o, b))) {
          seen.add(b.id);
          grew = true;
        }
      }
    }
    expect(bricks.filter((b) => !seen.has(b.id)).map((b) => b.id)).toEqual([]);
  });

  test.each(all)('%s uses only sizes from the catalogue', (_, bricks) => {
    for (const b of bricks) {
      const size = [Math.min(b.w, b.d), Math.max(b.w, b.d)];
      expect({ id: b.id, size: KIND_SIZES[b.kind ?? 'brick'].some((s) => s[0] === size[0] && s[1] === size[1]) }).toEqual({ id: b.id, size: true });
    }
  });

  test.each(SETS.flatMap((x) => x.challenge) as BuildId[])('%s is exactly 20 pieces', (id) => {
    expect(BUILDS[id]).toHaveLength(20);
  });

  test('both wings of the butterfly match', () => {
    const cells = BUILDS.butterfly.flatMap((b) => fills(b).map((f) => `${f.x},${f.y},${b.z},${b.color}`));
    const mirrored = BUILDS.butterfly.flatMap((b) => fills(b).map((f) => `${7 - f.x},${f.y},${b.z},${b.color}`));
    expect(new Set(mirrored)).toEqual(new Set(cells));
    expect(fourWay(BUILDS.butterfly).total).toBeGreaterThan(0);
  });

  test.each(SETS.flatMap((x) => x.blueprint) as BuildId[])('every piece of %s shows in at least one of its three pictures', (id) => {
    const v = views(BUILDS[id]);
    const colours = new Set([...v.top.values(), ...v.front.values(), ...v.side.values()]);
    for (const b of BUILDS[id]) expect(colours.has(b.color)).toBe(true);
  });

  test('every word over a build belongs to a piece, and counting ends on the right number', () => {
    for (const [id, c] of Object.entries(CHIPS)) expect({ id, n: c.from + c.say.length }).toEqual({ id, n: BUILDS[id as BuildId].length });
  });

  test('every video has one post, on its own Sunday, Tuesday or Thursday', () => {
    expect(POSTS.map((p) => p.id).sort()).toEqual(SETS.flatMap((s) => Object.values(s).flat()).sort());
    expect(new Set(POSTS.map((p) => p.day)).size).toBe(POSTS.length);
    for (const p of POSTS) {
      const day = new Date(`${p.day}T12:00Z`).getUTCDay();
      expect({ id: p.id, day }).toEqual({ id: p.id, day: { challenge: 0, trains: 2, blueprint: 4, changed: 4 }[p.series] });
    }
  });

  test('no brick maker is named in any post', () => {
    expect(JSON.stringify(POSTS)).not.toMatch(/lego|ليغو|ليجو/i);
  });
});
