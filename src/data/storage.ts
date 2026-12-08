/**
 * Native storage: a SQLite database on the facilitator's device, encrypted with SQLCipher
 * (enabled through the expo-sqlite config plugin in app.json). The encryption key is random,
 * generated on first run and kept in the device keychain / keystore via expo-secure-store.
 *
 * In Expo Go (which ships plain SQLite) `PRAGMA key` is ignored, so development still works;
 * store builds made with EAS are encrypted.
 */
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';

import type { KeyValueStorage } from './storage.types';

const DB_NAME = 'torkibricks.db';
const KEY_NAME = 'torkibricks.dbkey';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function databaseKey(): Promise<string> {
  const existing = await SecureStore.getItemAsync(KEY_NAME);
  if (existing) return existing;
  const bytes = await Crypto.getRandomBytesAsync(32);
  const key = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  await SecureStore.setItemAsync(KEY_NAME, key);
  return key;
}

async function open(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  const key = await databaseKey();
  // The key is hex we generated ourselves, so it is safe to inline: PRAGMA cannot bind values.
  await db.execAsync(`PRAGMA key = "x'${key}'";`);
  await db.execAsync(
    'PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);',
  );
  return db;
}

function database(): Promise<SQLite.SQLiteDatabase> {
  dbPromise ??= open();
  return dbPromise;
}

export const storage: KeyValueStorage = {
  async get(key) {
    const db = await database();
    const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', key);
    return row?.value ?? null;
  },
  async set(key, value) {
    const db = await database();
    await db.runAsync(
      'INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      key,
      value,
    );
  },
  async remove(key) {
    const db = await database();
    await db.runAsync('DELETE FROM kv WHERE key = ?', key);
  },
};

/** Small secrets (the PIN hash) go straight to the keychain / keystore. */
export const secure: KeyValueStorage = {
  get: (key) => SecureStore.getItemAsync(key.replace(/[^\w.-]/g, '_')),
  set: (key, value) => SecureStore.setItemAsync(key.replace(/[^\w.-]/g, '_'), value),
  remove: (key) => SecureStore.deleteItemAsync(key.replace(/[^\w.-]/g, '_')),
};
