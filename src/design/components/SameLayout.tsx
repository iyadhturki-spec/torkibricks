import type { ReactNode } from 'react';
import { experimental_LayoutConformance as LayoutConformance } from 'react-native';

/**
 * Phones: lay everything inside out by the same rules as the browser. React Native's older rules let a
 * brick-shaped button in a wrapping row grow to the height of the whole row and push the next one
 * under the card below.
 */
export function SameLayout({ children }: { children: ReactNode }) {
  return <LayoutConformance mode="strict">{children}</LayoutConformance>;
}
