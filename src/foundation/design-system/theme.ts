import {
  onPreferencesChangedElsewhere,
  readPreferences,
  writePreferences,
  type ThemePreference,
} from '@/foundation/platform/preferences';

const dark = () => window.matchMedia('(prefers-color-scheme: dark)');
let current: ThemePreference = 'system';

function apply(): void {
  const resolved = current === 'system' ? (dark().matches ? 'dark' : 'light') : current;
  document.documentElement.dataset.theme = resolved;
}

export function getTheme(): ThemePreference {
  return current;
}

/** Đổi theme ngay, không reload; lưu vào preferences. */
export function setTheme(t: ThemePreference): void {
  current = t;
  writePreferences({ ...readPreferences(), theme: t });
  apply();
}

/** Gọi một lần khi khởi động, trước khi render. */
export function initTheme(): void {
  current = readPreferences().theme;
  apply();
  dark().addEventListener('change', () => current === 'system' && apply());
  onPreferencesChangedElsewhere((p) => {
    current = p.theme;
    apply();
  });
}
