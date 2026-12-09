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
