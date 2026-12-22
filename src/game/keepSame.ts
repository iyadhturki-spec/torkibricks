/** The new props, but with the old value wherever the content is the same. Functions are always the new ones. */
export function keepSame<T extends object>(old: Partial<T>, next: T): T {
  const out = { ...next };
  for (const key of Object.keys(next) as (keyof T)[]) {
    const a = old[key];
    const b = next[key];
    if (typeof b === 'object' && b !== null && a !== b && JSON.stringify(a) === JSON.stringify(b)) out[key] = a as T[keyof T];
  }
  return out;
}
