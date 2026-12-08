import { secure, storage } from '@/data/storage';

import { createAppStore } from './store';

export const useApp = createAppStore(storage);
export { secure };
export { hasConsent } from './store';
export type { AppState, Language } from './store';
