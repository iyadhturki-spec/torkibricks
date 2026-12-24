/**
 * What is open in a row of things to win. One may be left behind: a child who is stuck goes on to the
 * next and comes back later, and is never shut out by a single hard one.
 */
export function canOpen(stars: Record<string, number>, ids: string[], i: number): boolean {
  return Boolean(stars[ids[i]]) || ids.slice(0, i).filter((id) => !stars[id]).length <= 1;
}
