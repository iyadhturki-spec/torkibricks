import type { ReactNode } from 'react';

/** The browser already uses the browser's layout rules. */
export function SameLayout({ children }: { children: ReactNode }) {
  return children;
}
