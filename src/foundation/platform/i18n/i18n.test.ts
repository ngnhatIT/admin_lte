import { beforeEach, expect, test } from 'vitest';
import { addModuleResources, getLanguage, i18n, initI18n, setLanguage } from '.';

beforeEach(() => localStorage.clear());

test('mặc định vi, fallback en, đổi ngôn ngữ lưu preference và đặt lang', async () => {
  initI18n();
  addModuleResources('demo', { vi: { hi: 'Xin chào' }, en: { hi: 'Hello', only: 'Only EN' } });
  expect(i18n.t('hi', { ns: 'demo' })).toBe('Xin chào');
  expect(i18n.t('only', { ns: 'demo' })).toBe('Only EN'); // fallback EN
  await setLanguage('en');
  expect(i18n.t('hi', { ns: 'demo' })).toBe('Hello');
  expect(getLanguage()).toBe('en');
  expect(document.documentElement.lang).toBe('en');
  expect(localStorage.getItem('eaf.prefs')).toContain('"language":"en"');
});
