import { beforeEach, expect, test, vi } from 'vitest';
import { auditFallbacks, clearMissingKeys, commonLocales, getMissingKeys, i18n, initI18n } from '.';

beforeEach(() => {
  localStorage.clear();
  clearMissingKeys();
});

test('ghi key thiếu, warn một lần mỗi key', () => {
  initI18n();
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  expect(i18n.t('nope', { ns: 'demo' })).toBe('nope');
  i18n.t('nope', { ns: 'demo' });
  expect(getMissingKeys().filter((k) => k.key === 'nope')).toEqual([
    { lng: 'en', ns: 'demo', key: 'nope' },
  ]);
  expect(warn).toHaveBeenCalledTimes(1);
  clearMissingKeys();
  expect(getMissingKeys()).toEqual([]);
  warn.mockRestore();
});

test('auditFallbacks báo key chỉ có ở EN', () => {
  const r = auditFallbacks({ en: { a: { b: 'x' }, c: 'y' }, vi: { a: { b: 'x' } } }, 'demo');
  expect(r).toEqual([{ lng: 'vi', ns: 'demo', key: 'c' }]);
});

test('common: 3 ngôn ngữ cùng tập key hai chiều, không rỗng', () => {
  expect(auditFallbacks(commonLocales, 'common')).toEqual([]);
  expect(auditFallbacks({ en: commonLocales.vi, ja: commonLocales.en }, 'common')).toEqual([]);
  expect(auditFallbacks({ en: commonLocales.ja, vi: commonLocales.en }, 'common')).toEqual([]);
  const walk = (o: Record<string, unknown>): string[] =>
    Object.values(o).flatMap((v) =>
      typeof v === 'object' ? walk(v as Record<string, unknown>) : [String(v)],
    );
  for (const l of Object.values(commonLocales))
    for (const s of walk(l)) expect(s.trim()).not.toBe('');
});
