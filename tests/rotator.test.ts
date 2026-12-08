import { assignRoles, rolesFor, roundsNeeded } from '@/domain/rotator';
import type { Role } from '@/domain/types';

describe('Role Rotator', () => {
  it.each([3, 4])('gives every learner every role once across the rounds (group of %i)', (n) => {
    const ids = Array.from({ length: n }, (_, i) => `l${i}`);
    const rounds = roundsNeeded(ids);
    expect(rounds).toBe(n);
    const held: Record<string, Set<Role>> = Object.fromEntries(ids.map((id) => [id, new Set<Role>()]));
    for (let r = 0; r < rounds; r++) {
      const roles = assignRoles(ids, r);
      // every role is filled exactly once per round
      expect(new Set(Object.values(roles)).size).toBe(n);
      for (const id of ids) held[id].add(roles[id]);
    }
    for (const id of ids) expect(held[id].size).toBe(n);
  });

  it('uses Engineer, Supplier and Builder for three, and adds a Leader for four', () => {
    expect(rolesFor(3)).toEqual(['engineer', 'supplier', 'builder']);
    expect(rolesFor(4)).toEqual(['engineer', 'supplier', 'builder', 'leader']);
  });

  it('refuses groups that are too small or too big', () => {
    expect(() => rolesFor(2)).toThrow();
    expect(() => rolesFor(5)).toThrow();
  });

  it('keeps a locked learner in their role while the others rotate', () => {
    const ids = ['a', 'b', 'c'];
    const locks = { b: 'supplier' as Role };
    expect(roundsNeeded(ids, locks)).toBe(2);
    const r0 = assignRoles(ids, 0, locks);
    const r1 = assignRoles(ids, 1, locks);
    expect(r0.b).toBe('supplier');
    expect(r1.b).toBe('supplier');
    expect(new Set([r0.a, r1.a])).toEqual(new Set(['engineer', 'builder']));
    expect(new Set([r0.c, r1.c])).toEqual(new Set(['engineer', 'builder']));
    expect(r0.a).not.toBe(r0.c);
  });
});
