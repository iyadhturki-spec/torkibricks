/**
 * Web storage. The web build exists for previews and demos only; real records live in the
 * encrypted on-device database of the native apps (see storage.ts).
 */
import type { KeyValueStorage } from './storage.types';

const PREFIX = 'torkibricks:';

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

export const storage: KeyValueStorage = {
  get: async (key) => safe(() => globalThis.localStorage?.getItem(PREFIX + key) ?? null, null),
  set: async (key, value) => safe(() => globalThis.localStorage?.setItem(PREFIX + key, value), undefined),
  remove: async (key) => safe(() => globalThis.localStorage?.removeItem(PREFIX + key), undefined),
};

export const secure: KeyValueStorage = storage;
