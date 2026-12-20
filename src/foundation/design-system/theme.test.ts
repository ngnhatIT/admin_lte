import { beforeEach, expect, test } from 'vitest';
import { getTheme, initTheme, setTheme } from './theme';

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  window.matchMedia = ((q: string) => ({
    matches: false,
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
});

test('mặc định system, hệ điều hành sáng → light', () => {
  initTheme();
  expect(getTheme()).toBe('system');
  expect(document.documentElement.dataset.theme).toBe('light');
});

test('setTheme đổi ngay và lưu; init lại thì khôi phục', () => {
  initTheme();
  setTheme('dark');
  expect(document.documentElement.dataset.theme).toBe('dark');
  delete document.documentElement.dataset.theme;
  initTheme();
  expect(getTheme()).toBe('dark');
  expect(document.documentElement.dataset.theme).toBe('dark');
});

test('preference hỏng → quay về system', () => {
  localStorage.setItem('eaf.prefs', '{"v":1,"theme":"neon"}');
  initTheme();
  expect(getTheme()).toBe('system');
});

test('P2: cửa sổ khác đổi theme (sự kiện storage) thì cửa sổ này đổi theo', () => {
  initTheme();
  localStorage.setItem('eaf.prefs', JSON.stringify({ v: 1, theme: 'dark' }));
  window.dispatchEvent(new StorageEvent('storage', { key: 'eaf.prefs' }));
  expect(getTheme()).toBe('dark');
  expect(document.documentElement.dataset.theme).toBe('dark');
});
