import { ROLES_FOR_GROUP, type Role } from './types';

/**
 * Role Rotator.
 *
 * Every learner should hold every role once across `n` rounds. A facilitator may lock a
 * learner into one role (for a child not ready to rotate); locked roles are taken out of
 * the rotation and the remaining learners rotate through the remaining roles.
 */
export function rolesFor(groupSize: number): Role[] {
  if (groupSize !== 3 && groupSize !== 4) {
    throw new Error(`Groups need 3 or 4 learners, got ${groupSize}`);
  }
  return ROLES_FOR_GROUP[groupSize];
}

export function assignRoles(
  learnerIds: string[],
  round: number,
  locks: Record<string, Role> = {},
): Record<string, Role> {
  const roles = rolesFor(learnerIds.length);
  const result: Record<string, Role> = {};

  const lockedRoles = new Set<Role>();
  for (const id of learnerIds) {
    const role = locks[id];
    if (role && roles.includes(role) && !lockedRoles.has(role)) {
      result[id] = role;
      lockedRoles.add(role);
    }
  }

  const free = learnerIds.filter((id) => !(id in result));
  const freeRoles = roles.filter((r) => !lockedRoles.has(r));
  const m = freeRoles.length;
  free.forEach((id, i) => {
    result[id] = freeRoles[(((i + round) % m) + m) % m];
  });
  return result;
}

/** Rounds needed so each unlocked learner holds each free role exactly once. */
export function roundsNeeded(learnerIds: string[], locks: Record<string, Role> = {}): number {
  const lockedCount = learnerIds.filter((id) => locks[id]).length;
  return Math.max(1, learnerIds.length - lockedCount);
}
