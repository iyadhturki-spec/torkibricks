import type { Brick } from '@/domain/challenges';
import { landing, topUnder } from '@/game/build3d';
import { matchesGoal } from '@/game/build3d';
import { findPath, getScene, heightAt, helperPath, STORY, truckStart } from '@/game/story';

const put = (scene: (typeof STORY)[number], built: Brick[], w: number, d: number, x: number, y: number): Brick[] => {
  const all = [...scene.land, ...built];
  // The child taps the highest thing under the brick, as a finger from above would.
  const spot = landing(all, { color: 'red', w, d }, { x: x + w / 2, y: y + d / 2, brickId: topUnder(all, { x, y, w, d })?.id });
  return [...built, { id: `u${built.length}`, ...spot }];
};

describe('Story scenes', () => {
  it('start unsolved: Torki cannot reach his friend yet', () => {
    for (const scene of STORY) expect(findPath(scene, [])).toBeNull();
  });

  it('the river: one long brick spans the water from bank to bank', () => {
    const scene = getScene('river')!;
    const built = put(scene, [], 4, 2, 4, 5);
    expect(built[0]).toMatchObject({ x: 4, z: 3 }); // resting on both banks, over the water
    const path = findPath(scene, built)!;
    expect(path).not.toBeNull();
    expect(path[0]).toMatchObject(scene.torki);
  });

  it('the river: stepping stones in the water work too', () => {
    const scene = getScene('river')!;
    const built = put(scene, [], 2, 2, 5, 5);
    expect(built[0].z).toBe(0);
    expect(findPath(scene, built)).not.toBeNull();
  });

  it('the cliff: needs steps, one layer at a time', () => {
    const scene = getScene('cliff')!;
    let built = put(scene, [], 2, 2, 5, 5);
    expect(findPath(scene, built)).toBeNull(); // one step is not enough for a three-layer cliff
    built = put(scene, built, 1, 2, 5, 5);
    expect(heightAt([...scene.land, ...built], 5, 5)).toBe(6);
    expect(findPath(scene, built)).not.toBeNull();
  });

  it('the hill: a bridge and a step together', () => {
    const scene = getScene('hill')!;
    let built = put(scene, [], 4, 2, 5, 5);
    expect(findPath(scene, built)).toBeNull();
    built = put(scene, built, 2, 2, 3, 5);
    expect(findPath(scene, built)).not.toBeNull();
  });

  it('a brick hanging over Torki is a roof, not a lift', () => {
    const scene = getScene('cliff')!;
    // Steps built in the air from the cliff top, reaching out over Torki's head.
    let built = put(scene, [], 4, 2, 3, 5); // on the cliff edge, overhanging
    built = put(scene, built, 4, 2, 6, 5); // on top of that, out over Torki at (9, 6)
    expect(built[0].z).toBe(9);
    expect(built[1].z).toBe(12);
    expect(heightAt([...scene.land, ...built], scene.torki.x, scene.torki.y)).toBe(15);
    expect(findPath(scene, built)).toBeNull();
  });

  it('walks under a bridge that is high enough', () => {
    const scene = getScene('river')!;
    // A stepping stone, and a brick lying across the bank high above the path: still fine.
    let built = put(scene, [], 2, 2, 5, 5);
    expect(findPath(scene, built)).not.toBeNull();
    built = [...built, { id: 'roof', x: 1, y: 6, z: 9, w: 3, d: 1, color: 'red' as const }];
    expect(findPath(scene, built)).not.toBeNull();
  });

  it('walks only in single hops, never through water', () => {
    const scene = getScene('hill')!;
    const built = put(scene, put(scene, [], 4, 2, 5, 5), 2, 2, 3, 5);
    const path = findPath(scene, built)!;
    for (let i = 1; i < path.length; i++) {
      expect(Math.abs(path[i].x - path[i - 1].x) + Math.abs(path[i].y - path[i - 1].y)).toBe(1);
      expect(Math.abs(path[i].layer - path[i - 1].layer)).toBeLessThanOrEqual(3);
    }
  });

  describe('Rescue Town', () => {
    it('Torki waits while the fire burns, even though the bridge is there', () => {
      const scene = getScene('fire')!;
      expect(findPath(scene, [])).toBeNull();
      expect(findPath(scene, [], true)).not.toBeNull();
    });

    it('the firefighter cannot jump off the hill, but one step gets her to the fire', () => {
      const scene = getScene('fire')!;
      expect(helperPath(scene, [])).toBeNull();
      const built = put(scene, [], 2, 2, 3, 9);
      expect(built[0].z).toBe(3);
      const path = helperPath(scene, built)!;
      expect(path[0]).toMatchObject({ ...scene.helper!.at, layer: 9 });
      expect(path[path.length - 1]).toMatchObject({ x: 4, layer: 3 });
    });

    it('the truck model can be built on the road and then drives to the fire', () => {
      const scene = getScene('truck')!;
      const built = scene.truck!.map((b) => ({ ...b, x: b.x + 6, y: b.y + 5 }));
      expect(matchesGoal(built, scene.truck!)).toBe(true);
      const turned = scene.truck!.map((b) => ({ ...b, x: 8 - b.y - b.d, y: b.x + 4, w: b.d, d: b.w }));
      expect(matchesGoal(turned, scene.truck!)).toBe(true);
      const path = helperPath(scene, [], truckStart(built))!;
      expect(path[path.length - 1].x).toBe(3);
    });

    it('the police officer needs a bridge; then the cars stop and Torki can cross between them', () => {
      const scene = getScene('crossing')!;
      expect(helperPath(scene, [])).toBeNull();
      const built = put(scene, [], 2, 4, 9, 1);
      const way = helperPath(scene, built)!;
      expect(way[way.length - 1].x).toBe(7);
      const path = findPath(scene, built, true)!;
      expect(path).not.toBeNull();
      for (const car of scene.hazard!.cars!) expect(path.some((n) => n.x === car.x && n.y === car.y)).toBe(false);
    });
  });

  describe('Jungle', () => {
    it('the gorilla needs a bridge to reach the rocks; then the way is free', () => {
      const scene = getScene('boulder')!;
      expect(helperPath(scene, [])).toBeNull();
      const built = put(scene, [], 2, 4, 9, 1);
      const way = helperPath(scene, built)!;
      expect(way[way.length - 1]).toMatchObject({ x: 7 });
      expect(findPath(scene, built, true)).not.toBeNull();
    });

    it('the monkey climbs two layers at once: one step is enough for her, not for Torki', () => {
      const scene = getScene('vine')!;
      expect(helperPath(scene, [])).toBeNull();
      const built = put(scene, [], 2, 2, 5, 6);
      const way = helperPath(scene, built)!;
      expect(way[way.length - 1].layer).toBe(9);
      // Without the vine ladder Torki could not follow; with it he can.
      expect(findPath({ ...scene, reward: undefined }, built, true)).toBeNull();
      expect(findPath(scene, built, true)).not.toBeNull();
    });

    it('the waterfall: a bridge for both, and the monkey lets the ladder down', () => {
      const scene = getScene('falls')!;
      expect(helperPath(scene, [])).toBeNull();
      const built = put(scene, [], 4, 2, 5, 6);
      expect(helperPath(scene, built)).not.toBeNull();
      expect(findPath({ ...scene, reward: undefined }, built, true)).toBeNull();
      expect(findPath(scene, built, true)).not.toBeNull();
    });
  });

  describe('Pond', () => {
    it('the duck needs a step down from her rock, then swims over and the raft makes a bridge', () => {
      const scene = getScene('pond')!;
      expect(helperPath(scene, [])).toBeNull();
      const built = put(scene, [], 1, 2, 8, 0);
      const way = helperPath(scene, built)!;
      expect(way[way.length - 1]).toMatchObject({ x: 4, y: 6, layer: 0 });
      expect(findPath({ ...scene, reward: undefined }, built, true)).toBeNull();
      expect(findPath(scene, built, true)).not.toBeNull();
    });

    it('the raft on the ledge: the duck needs a step on the far bank', () => {
      const scene = getScene('ledge')!;
      expect(helperPath(scene, [])).toBeNull();
      const built = put(scene, [], 1, 2, 3, 5);
      const way = helperPath(scene, built)!;
      expect(way[way.length - 1]).toMatchObject({ x: 3, y: 5, layer: 6 });
      expect(findPath(scene, built, true)).not.toBeNull();
    });
  });

  describe('Ice land', () => {
    it('the penguin slides past the igloo until one brick stops him in the right row', () => {
      const scene = getScene('slide')!;
      expect(helperPath(scene, [])).toBeNull();
      const built = put(scene, [], 1, 1, 10, 7);
      const way = helperPath(scene, built)!;
      expect(way[way.length - 1]).toMatchObject({ x: 3, y: 6 });
      // He glides cell by cell, never jumping.
      for (let i = 1; i < way.length; i++) expect(Math.abs(way[i].x - way[i - 1].x) + Math.abs(way[i].y - way[i - 1].y)).toBe(1);
      expect(findPath(scene, built, true)).not.toBeNull();
    });

    it('the hole in the ice: one stopper is not enough, two are', () => {
      const scene = getScene('hole')!;
      expect(helperPath(scene, [])).toBeNull();
      for (let x = 0; x < 12; x++) for (let y = 0; y < 12; y++) {
        const one = put(scene, [], 1, 1, x, y);
        if (one[0].z === 3) expect([x, y, helperPath(scene, one)]).toEqual([x, y, null]);
      }
      const built = put(scene, put(scene, [], 1, 1, 2, 9), 1, 1, 3, 2);
      const way = helperPath(scene, built)!;
      expect(way[way.length - 1]).toMatchObject({ x: 3, y: 3 });
      expect(findPath(scene, built, true)).not.toBeNull();
    });

    it('rock and ledge: the duck needs a step down and a step up, not just one of them', () => {
      const scene = getScene('reeds')!;
      const down = { id: 'a', x: 8, y: 0, z: 3, w: 1, d: 2, color: 'red' as const };
      const up = { id: 'b', x: 3, y: 5, z: 3, w: 1, d: 2, color: 'red' as const };
      expect(helperPath(scene, [])).toBeNull();
      expect(helperPath(scene, [down])).toBeNull();
      expect(helperPath(scene, [up])).toBeNull();
      expect(helperPath(scene, [down, up])).not.toBeNull();
      expect(findPath(scene, [down, up], false)).toBeNull();
      expect(findPath(scene, [down, up], true)).not.toBeNull();
    });

    it('the ice rock: no single brick anywhere is enough, two are', () => {
      const scene = getScene('maze')!;
      const at = (id: string, x: number, y: number) => ({ id, x, y, z: 3, w: 1, d: 1, color: 'red' as const });
      expect(helperPath(scene, [])).toBeNull();
      for (let x = 0; x < 12; x++) for (let y = 0; y < 12; y++) expect(helperPath(scene, [at('a', x, y)])).toBeNull();
      const two = [at('a', 2, 1), at('b', 3, 7)];
      expect(helperPath(scene, two)).not.toBeNull();
      expect(findPath(scene, two, true)).not.toBeNull();
    });
  });
});
