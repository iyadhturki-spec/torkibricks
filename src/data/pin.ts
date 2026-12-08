import * as Crypto from 'expo-crypto';

import type { KeyValueStorage } from './storage.types';

const PIN_KEY = 'pin.v1';

async function hash(pin: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);
}

export const PIN_LENGTH = 4;

export function isValidPin(pin: string): boolean {
  return new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin);
}

export async function hasPin(secure: KeyValueStorage): Promise<boolean> {
  return (await secure.get(PIN_KEY)) !== null;
}

export async function setPin(secure: KeyValueStorage, pin: string): Promise<void> {
  if (!isValidPin(pin)) throw new Error('PIN must be 4 digits');
  const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
  await secure.set(PIN_KEY, JSON.stringify({ salt, hash: await hash(pin, salt) }));
}

export async function checkPin(secure: KeyValueStorage, pin: string): Promise<boolean> {
  const raw = await secure.get(PIN_KEY);
  if (!raw) return false;
  try {
    const { salt, hash: stored } = JSON.parse(raw) as { salt: string; hash: string };
    return (await hash(pin, salt)) === stored;
  } catch {
    return false;
  }
}

export async function clearPin(secure: KeyValueStorage): Promise<void> {
  await secure.remove(PIN_KEY);
}
