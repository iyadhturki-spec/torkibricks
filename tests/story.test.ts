import type { Brick } from '@/domain/challenges';
import { landing } from '@/game/build3d';
import { findPath, getScene, heightAt, STORY } from '@/game/story';

const put = (scene: (typeof STORY)[number], built: Brick[], w: number, d: number, x: number, y: number): Brick[] => {
  const spot = landing([...scene.land, ...built], { color: 'red', w, d }, { x: x + w / 2, y: y + d / 2 });
  return [...built, { id: `u${built.length}`, ...spot }];
};

describe('Story scenes', () => {
  it('start unsolved: Torki cannot reach his friend yet', () => {
    for (const scene of STORY) expect(findPath(scene, [])).toBeNull();
  });

  it('the river: one long brick spans the water from bank to bank', () => {
    const scene = getScene('river')!;
    const built = put(scene, [], 4, 2, 4, 5);
    expect(built[0]).toMatchObject({ x: 4, z: 1 }); // resting on both banks, over the water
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
    expect(heightAt([...scene.land, ...built], 5, 5)).toBe(2);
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
    expect(built[0].z).toBe(3);
    expect(built[1].z).toBe(4);
    expect(heightAt([...scene.land, ...built], scene.torki.x, scene.torki.y)).toBe(5);
    expect(findPath(scene, built)).toBeNull();
  });

  it('walks under a bridge that is high enough', () => {
    const scene = getScene('river')!;
    // A stepping stone, and a brick lying across the bank high above the path: still fine.
    let built = put(scene, [], 2, 2, 5, 5);
    expect(findPath(scene, built)).not.toBeNull();
    built = [...built, { id: 'roof', x: 1, y: 6, z: 3, w: 3, d: 1, color: 'red' as const }];
    expect(findPath(scene, built)).not.toBeNull();
  });

  it('walks only in single hops, never through water', () => {
    const scene = getScene('hill')!;
    const built = put(scene, put(scene, [], 4, 2, 5, 5), 2, 2, 3, 5);
    const path = findPath(scene, built)!;
    for (let i = 1; i < path.length; i++) {
      expect(Math.abs(path[i].x - path[i - 1].x) + Math.abs(path[i].y - path[i - 1].y)).toBe(1);
      expect(Math.abs(path[i].layer - path[i - 1].layer)).toBeLessThanOrEqual(1);
    }
  });
});
