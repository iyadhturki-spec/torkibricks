import { checkPin, clearPin, hasPin, isValidPin, setPin } from '@/data/pin';
import { memoryStorage } from '@/data/storage.types';

jest.mock('expo-crypto', () => {
  const { createHash } = require('crypto');
  return {
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: async (_: string, value: string) => createHash('sha256').update(value).digest('hex'),
  };
});

describe('Grown-up PIN', () => {
  it('accepts only four digits', () => {
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('123')).toBe(false);
    expect(isValidPin('12a4')).toBe(false);
  });

  it('stores a salted hash, never the PIN itself', async () => {
    const secure = memoryStorage();
    expect(await hasPin(secure)).toBe(false);
    await setPin(secure, '4821');
    expect(await hasPin(secure)).toBe(true);
    expect(await secure.get('pin.v1')).not.toContain('4821');
    expect(await checkPin(secure, '4821')).toBe(true);
    expect(await checkPin(secure, '0000')).toBe(false);
    await clearPin(secure);
    expect(await checkPin(secure, '4821')).toBe(false);
  });
});
