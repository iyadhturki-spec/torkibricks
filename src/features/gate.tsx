import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';

import { useApp } from '@/state';

/** Everything behind this needs the grown-up PIN. It also serves as the stores' parental gate. */
export function Gate({ children }: { children: ReactNode }) {
  const unlocked = useApp((s) => s.unlocked);
  if (!unlocked) return <Redirect href="/lock" />;
  return <>{children}</>;
}
