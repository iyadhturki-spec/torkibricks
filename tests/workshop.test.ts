import type { Brick } from '@/domain/challenges';
import { collides, holds } from '@/game/build3d';
import { KIND_SIZES } from '@/game/catalogue';
import { balance, fourWay, getScenario, lean, SAW, SCENARIOS, SHOP_TYPES, shopStars, stepProblem, stepsWork, suggested, views, viewsMatched, weakJoints } from '@/game/workshop';
import { ar } from '@/i18n/ar';
import { en } from '@/i18n/en';

let n = 0;
const b = (x: number, y: number, z: number, w: number, d: number, color: Brick['color'] = 'red', kind?: Brick['kind'], face?: Brick['face']): Brick => ({ id: `t${n++}`, x, y, z, w, d, color, ...(kind ? { kind } : {}), ...(face !== undefined ? { face } : {}) });
const moved = (list: Brick[], dx: number, dy: number): Brick[] => list.map((k) => ({ ...k, id: `m${n++}`, x: k.x + dx, y: k.y + dy }));
const goalOf = (id: string) => getScenario(id)!.goal!;

/** A build that wins each scenario, and one that nearly does. */
const WIN: Record<string, Brick[]> = {
  'bp-step': moved(goalOf('bp-step'), 4, 4),
  'bp-gate': moved(goalOf('bp-gate'), 3, 6),
  'bp-corner': moved(goalOf('bp-corner'), 5, 2),
  // A door frame is three bricks tall: with one brick on top that is four, in two pieces.
  'bg-tall': [b(4, 4, 0, 3, 1, 'red', 'door'), b(4, 4, 9, 1, 1)],
  // Wall panels are two bricks tall and four long.
  'bg-wall': [b(0, 5, 0, 4, 1), b(4, 5, 0, 4, 1), b(0, 5, 3, 4, 1, 'blue', 'panel'), b(4, 5, 3, 4, 1, 'blue', 'panel')],
  'bg-three': [b(4, 4, 0, 3, 1, 'red', 'door'), b(4, 4, 9, 3, 1, 'blue', 'door'), b(4, 4, 18, 1, 1, 'yellow')],
  'st-wall': [b(0, 5, 0, 2, 1), b(2, 5, 0, 2, 1), b(0, 5, 3, 1, 1), b(1, 5, 3, 2, 1), b(3, 5, 3, 1, 1)],
  'st-long': [b(0, 5, 0, 3, 1), b(3, 5, 0, 3, 1), b(0, 5, 3, 2, 1), b(2, 5, 3, 2, 1), b(4, 5, 3, 2, 1), b(0, 5, 6, 3, 1), b(3, 5, 6, 3, 1)],
  // A long base, two arms stepping out, and a weight on the back.
  'st-crane': [b(0, 4, 0, 6, 2), b(4, 4, 3, 6, 2), b(6, 4, 6, 6, 2), b(0, 4, 3, 4, 2)],
  'pt-row': [b(6, 5, 0, 2, 2, 'blue'), b(8, 5, 0, 2, 2, 'red'), b(10, 5, 0, 2, 2, 'blue')],
  'pt-steps': [b(6, 5, 0, 2, 2, 'red'), b(8, 5, 0, 2, 2, 'blue'), b(8, 5, 3, 2, 2, 'blue'), b(10, 5, 0, 2, 2, 'yellow'), b(10, 5, 3, 2, 2, 'yellow'), b(10, 5, 6, 2, 2, 'yellow')],
  'pt-star': [b(5, 5, 0, 2, 2, 'yellow'), b(3, 5, 0, 2, 2), b(7, 5, 0, 2, 2), b(5, 3, 0, 2, 2), b(5, 7, 0, 2, 2), b(4, 4, 0, 1, 1, 'blue'), b(7, 4, 0, 1, 1, 'blue'), b(4, 7, 0, 1, 1, 'blue'), b(7, 7, 0, 1, 1, 'blue')],
  'mm-four': moved(goalOf('mm-four'), 3, 3),
  'mm-six': moved(goalOf('mm-six'), 2, 6),
  'mm-eight': moved(goalOf('mm-eight'), 6, 1),
  // The same brick, as far out on the other side.
  'mc-even': [b(9, 5, 4, 2, 2)],
  // Two bricks two studs from the middle are held by one brick four studs out.
  'mc-far': [b(9, 5, 4, 2, 2, 'yellow')],
  'mc-mixed': [b(9, 5, 4, 2, 2), b(7, 5, 4, 2, 2, 'blue', 'plate')],
  'ev-wall': [b(0, 5, 0, 3, 1), b(3, 5, 0, 3, 1), b(0, 5, 3, 2, 1, 'blue'), b(2, 5, 3, 2, 1, 'blue'), b(4, 5, 3, 2, 1, 'blue')],
  // A long foot, a tower at its end, and the arm on top.
  'ev-crane': [b(0, 4, 0, 6, 2), b(4, 4, 3, 2, 2), b(4, 4, 6, 2, 2), b(4, 4, 9, 6, 2)],
};
WIN['ev-monument'] = [...WIN['pt-star'].map((k) => ({ ...k, id: `e${n++}` })), b(5, 5, 3, 2, 2, 'yellow'), b(5, 5, 6, 2, 2)];
const recolour = (list: Brick[], i: number, color: Brick['color']) => list.map((k, at) => (at === i ? { ...k, color } : k));
const NEAR: Record<string, Brick[]> = {
  // The yellow brick on the wrong side.
  'bp-step': WIN['bp-step'].map((k) => (k.color === 'yellow' ? { ...k, x: k.x - 2 } : k)),
  'bp-gate': WIN['bp-gate'].slice(0, 5),
  // Right from the front, wrong in depth.
  'bp-corner': WIN['bp-corner'].map((k) => (k.color === 'blue' || k.color === 'white' ? { ...k, y: k.y - 2 } : k)),
  'bg-tall': [0, 3, 6, 9].map((z) => b(4, 4, z, 1, 1)),
  'bg-wall': [0, 3, 6].flatMap((z) => [b(0, 5, z, 4, 1), b(4, 5, z, 4, 1)]),
  'bg-three': recolour(recolour(WIN['bg-three'], 1, 'red'), 2, 'red'),
  // The second row laid exactly like the first: the joints line up.
  'st-wall': [b(0, 5, 0, 2, 1), b(2, 5, 0, 2, 1), b(0, 5, 3, 2, 1), b(2, 5, 3, 2, 1)],
  'st-long': [...WIN['st-long'].slice(0, 5), b(0, 5, 6, 2, 1), b(2, 5, 6, 2, 1), b(4, 5, 6, 2, 1)],
  'st-crane': WIN['st-crane'].slice(0, 3),
  'pt-row': recolour(WIN['pt-row'], 0, 'red'),
  'pt-steps': WIN['pt-steps'].slice(0, 5),
  'pt-star': WIN['pt-star'].slice(0, 8),
  'mm-four': recolour(WIN['mm-four'], 3, 'orange'),
  'mm-six': WIN['mm-six'].map((k) => (k.kind === 'tile' ? { ...k, kind: 'plate' as const } : k)),
  // The slope turned the wrong way.
  'mm-eight': WIN['mm-eight'].map((k) => (k.kind === 'slope' ? { ...k, face: 2 as const } : k)),
  // One stud too near the middle.
  'mc-even': [b(8, 5, 4, 2, 2)],
  'mc-far': [b(7, 5, 4, 2, 2, 'yellow')],
  // Level, but with three pieces.
  'mc-mixed': [b(8, 5, 4, 2, 2), b(8, 5, 7, 2, 2, 'blue', 'plate'), b(6, 5, 4, 2, 2, 'blue', 'plate')],
  // Strong and long, but all one colour.
  'ev-wall': WIN['ev-wall'].map((k) => ({ ...k, color: 'red' as const })),
  // Without the long foot it reaches further past its feet, and tips.
  'ev-crane': WIN['ev-crane'].slice(1).map((k) => ({ ...k, z: k.z - 3 })),
  // The top brick off the middle.
  'ev-monument': WIN['ev-monument'].map((k, i, all) => (i === all.length - 1 ? { ...k, x: k.x + 1 } : k)),
};
/** Write the steps: the cards (by their place in the model) in an order that works, and one that goes wrong at its last card. */
const BUILDS = SCENARIOS.filter((s) => s.type !== 'steps');
const WRITTEN = SCENARIOS.filter((s) => s.type === 'steps');
const order = (id: string) => goalOf(id).map((k, i) => ({ k, i })).sort((a, c) => a.k.z - c.k.z || a.i - c.i).map((x) => x.i);
const STEPS: Record<string, { win: number[]; slip: number[] }> = {
  // The top brick before the bricks it stands on.
  'ws-tower': { win: order('ws-tower'), slip: [0, 3] },
  // The arch before the plate that stands under it.
  'ws-gate': { win: order('ws-gate'), slip: [0, 2, 1, 3, 5, 4] },
  // The roof before the little table under it.
  'ws-table': { win: order('ws-table'), slip: [0, 1, 2, 3, 4, 7, 5] },
};
/** Can it be built by hand, piece by piece from the bottom: nothing shares space and everything grips? */
function buildable(list: Brick[], land: Brick[] = []): boolean {
  const placed: Brick[] = [...land];
  for (const k of [...list].sort((a, c) => a.z - c.z)) {
    if (collides(placed, k) || !holds(placed, k)) return false;
    placed.push(k);
  }
  return true;
}

// The browser check plays these same builds: tools/workshop-answers.json is written from here with DUMP_ANSWERS=1.
const ANSWERS = JSON.stringify({ WIN, NEAR, STEPS });
if (process.env.DUMP_ANSWERS) require('fs').writeFileSync(require('path').join(process.cwd(), 'tools', 'workshop-answers.json'), ANSWERS);

describe("Torki's workshop", () => {
  it('the answers the browser check plays are these ones', () => {
    expect(require('fs').readFileSync(require('path').join(process.cwd(), 'tools', 'workshop-answers.json'), 'utf8')).toBe(ANSWERS);
  });

  it('has three levels of every type', () => {
    for (const type of SHOP_TYPES) expect(SCENARIOS.filter((s) => s.type === type).map((s) => s.level)).toEqual([1, 2, 3]);
    expect(new Set(SCENARIOS.map((s) => s.id)).size).toBe(24);
  });

  it.each(BUILDS.map((s) => s.id))('%s: starts undone, has a winning build that can be built by hand, and a near miss that does not win', (id) => {
    const s = getScenario(id)!;
    expect(s.check([]).done).toBe(false);
    const won = s.check(WIN[id]);
    expect(won).toMatchObject({ done: true });
    expect(won.why).toBeUndefined();
    expect(buildable(WIN[id], s.given)).toBe(true);
    if (s.limit) expect(WIN[id].length).toBeLessThanOrEqual(s.limit);
    expect(s.check(NEAR[id]).done).toBe(false);
  });

  it.each(BUILDS.map((s) => s.id))('%s: the winning build only uses pieces on offer', (id) => {
    const s = getScenario(id)!;
    for (const k of WIN[id]) {
      const kind = k.kind ?? 'brick';
      expect(s.kinds).toContain(kind);
      expect(s.colors).toContain(k.color);
      const sizes = kind === 'brick' ? s.sizes : KIND_SIZES[kind];
      expect(sizes.some(([short, long]) => short === Math.min(k.w, k.d) && long === Math.max(k.w, k.d))).toBe(true);
    }
  });

  it('every scenario has a name and a goal in both languages', () => {
    for (const s of SCENARIOS) {
      for (const lang of [en, ar]) {
        const text = (lang.game.shop.items as Record<string, { name: string; goal: string }>)[s.id];
        expect(text?.name).toBeTruthy();
        expect(text?.goal).toBeTruthy();
      }
    }
  });

  it('a blueprint is three flat pictures, and a build may stand any way round', () => {
    const goal = goalOf('bp-step');
    const v = views(goal);
    expect(v.top.size).toBe(8);
    expect(v.top.get('0,0')).toBe('red');
    expect(v.top.get('2,0')).toBe('yellow');
    // From the front: red one brick tall on the left, blue with yellow on it on the right.
    expect(v.front.get('0,0')).toBe('red');
    expect(v.front.get('2,2')).toBe('blue');
    expect(v.front.get('3,5')).toBe('yellow');
    expect(v.front.has('0,3')).toBe(false);
    // From the right side only the tall part shows.
    expect([...new Set(v.side.values())].sort()).toEqual(['blue', 'yellow']);
    // Turned a quarter on the table it is still the same model.
    const turned = goal.map((k) => ({ ...k, x: 10 - k.y - k.d, y: k.x, w: k.d, d: k.w }));
    expect(viewsMatched(turned, goal)).toBe(3);
    expect(viewsMatched(NEAR['bp-corner'], goalOf('bp-corner'))).toBeLessThan(3);
  });

  it('says why a build is not there yet', () => {
    expect(getScenario('bg-tall')!.check(NEAR['bg-tall']).why).toBe('tooMany');
    expect(getScenario('bg-three')!.check(NEAR['bg-three']).why).toBe('colours');
    expect(getScenario('st-wall')!.check(NEAR['st-wall']).why).toBe('weak');
    expect(getScenario('st-crane')!.check(NEAR['st-crane']).why).toBe('tips');
    expect(getScenario('ev-wall')!.check(NEAR['ev-wall']).why).toBe('colours');
    expect(getScenario('ev-crane')!.check(NEAR['ev-crane']).why).toBe('tips');
  });

  it('a wall is weak only where a joint is right above a joint', () => {
    expect(weakJoints(WIN['st-wall'])).toBe(0);
    expect(weakJoints(NEAR['st-wall'])).toBe(1);
    expect(weakJoints([b(0, 0, 0, 4, 1), b(0, 0, 3, 4, 1)])).toBe(0);
  });

  it('an arm tips when its weight is past its feet, and a weight on the back steadies it', () => {
    expect(balance([b(0, 0, 0, 2, 2)])).toEqual({ reach: 0, steady: true });
    expect(balance(NEAR['st-crane'])).toMatchObject({ reach: 6, steady: false });
    expect(balance(WIN['st-crane'])).toMatchObject({ reach: 6, steady: true });
  });

  it('four-way symmetry is about the build itself, wherever it stands', () => {
    expect(fourWay(WIN['pt-star'])).toEqual({ matched: 24, total: 24, colours: 3 });
    expect(fourWay(moved(WIN['pt-star'], 1, -2))).toEqual({ matched: 24, total: 24, colours: 3 });
    expect(fourWay(NEAR['pt-star']).matched).toBeLessThan(fourWay(NEAR['pt-star']).total);
  });

  it('a see-saw is level when weight times distance is the same on both sides', () => {
    expect(lean(SAW, [])).toBe(0);
    expect(lean(SAW, [b(1, 5, 4, 2, 2)])).toBeLessThan(0);
    expect(lean(SAW, [b(1, 5, 4, 2, 2), b(9, 5, 4, 2, 2)])).toBe(0);
    // Twice the weight at half the distance.
    expect(lean(SAW, [b(3, 5, 4, 2, 2), b(3, 5, 7, 2, 2), b(9, 5, 4, 2, 2)])).toBe(0);
    // A brick weighs three plates.
    expect(lean(SAW, [b(1, 5, 4, 2, 2), b(9, 5, 4, 2, 2, 'red', 'plate'), b(9, 5, 5, 2, 2, 'red', 'plate'), b(9, 5, 6, 2, 2, 'red', 'plate')])).toBe(0);
    // A piece standing on the table beside the beam weighs nothing on it.
    expect(lean(SAW, [b(1, 8, 0, 2, 2), b(1, 8, 3, 2, 2)])).toBe(0);
    expect(getScenario('mc-even')!.check(NEAR['mc-even']).why).toBe('left');
    expect(getScenario('mc-even')!.check([b(9, 5, 4, 2, 2), b(9, 5, 7, 2, 2)]).why).toBe('right');
    expect(getScenario('mc-mixed')!.check(NEAR['mc-mixed']).why).toBe('tooMany');
    // An empty see-saw with a level beam is not a win: something must be put on.
    expect(getScenario('mc-even')!.check([b(0, 0, 0, 2, 2)]).done).toBe(false);
  });

  it.each(WRITTEN.map((s) => s.id))('%s: has an order that works and one that goes wrong', (id) => {
    const goal = goalOf(id);
    const ids = (list: number[]) => list.map((i) => goal[i].id);
    expect(stepsWork(goal, ids(STEPS[id].win))).toBe(true);
    const slip = ids(STEPS[id].slip);
    slip.slice(0, -1).forEach((x, i) => expect(stepProblem(goal, slip.slice(0, i), x)).toBeNull());
    expect(stepProblem(goal, slip.slice(0, -1), slip[slip.length - 1])).not.toBeNull();
    // The model itself can be built by hand in the winning order.
    expect(buildable(goal)).toBe(true);
    expect(stepsWork(goal, ids(STEPS[id].win).reverse())).toBe(false);
  });

  it('a step is refused when nothing is under it, or something is already above it', () => {
    const gate = goalOf('ws-gate');
    expect(stepProblem(gate, [], gate[1].id)).toBe('floats');
    expect(stepProblem(gate, [gate[0].id], gate[1].id)).toBeNull();
    // The plate under the arch, once the arch is on.
    expect(stepProblem(gate, [gate[0].id, gate[1].id, gate[2].id, gate[3].id, gate[5].id], gate[4].id)).toBe('covered');
    expect(stepsWork(gate, gate.map((k) => k.id).slice(0, 3))).toBe(false);
  });

  it('stars and the next thing to try', () => {
    expect([shopStars(0), shopStars(1), shopStars(5)]).toEqual([3, 2, 1]);
    expect(suggested({})).toEqual(['bp-step', 'bg-tall', 'st-wall', 'pt-row', 'mm-four', 'mc-even', 'ws-tower', 'ev-wall']);
    expect(suggested({ 'shop-bp-step': 3, 'shop-bg-tall': 2, 'shop-bg-wall': 3, 'shop-bg-three': 3 })).toEqual(['bp-gate', 'st-wall', 'pt-row', 'mm-four', 'mc-even', 'ws-tower', 'ev-wall']);
  });
});
