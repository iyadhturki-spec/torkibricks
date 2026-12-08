import { ar } from '@/i18n/ar';
import { en } from '@/i18n/en';

const PLURAL = /_(zero|one|two|few|many|other)$/;

function keys(obj: unknown, prefix = ''): string[] {
  if (Array.isArray(obj)) return [`${prefix}[${obj.length}]`];
  if (obj && typeof obj === 'object') {
    return Object.entries(obj).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
  }
  return [prefix.replace(PLURAL, '')];
}

describe('Translations', () => {
  it('Arabic covers exactly the same strings as English', () => {
    const e = [...new Set(keys(en))].sort();
    const a = [...new Set(keys(ar))].sort();
    expect(a).toEqual(e);
  });

  it('never uses the trademarked brick brand name', () => {
    expect(JSON.stringify(en) + JSON.stringify(ar)).not.toMatch(/lego|ليغو|ليجو/i);
  });

  it('has the eight club rules in both languages', () => {
    expect(en.rules).toHaveLength(8);
    expect(ar.rules).toHaveLength(8);
  });
});
