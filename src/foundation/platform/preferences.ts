// PC-19 (một phần): preferences có version, scope device. Chỉ giá trị không nhạy cảm.
const KEY = 'eaf.prefs';
const VERSION = 1;

export type ThemePreference = 'light' | 'dark' | 'system';
export type Locale = 'vi' | 'ja' | 'en';
export type DensityPreference = 'compact' | 'standard' | 'comfortable';
export const DENSITIES: readonly DensityPreference[] = ['compact', 'standard', 'comfortable'];
export const LOCALES: readonly Locale[] = ['vi', 'ja', 'en'];

export interface Preferences {
  theme: ThemePreference;
  language: Locale;
  sidebarCollapsed: boolean;
  /** Mật độ hàng mặc định của grid; từng grid có thể ghi đè. */
  density: DensityPreference;
}
const DEFAULTS: Preferences = {
  theme: 'system',
  language: 'vi',
  sidebarCollapsed: false,
  density: 'standard',
};

/** Từng field được kiểm riêng: field hỏng quay về mặc định, field khác giữ nguyên. */
export function readPreferences(): Preferences {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (raw && typeof raw === 'object' && (raw as { v?: unknown }).v === VERSION) {
      const r = raw as Record<string, unknown>;
      return {
        theme:
          r.theme === 'light' || r.theme === 'dark' || r.theme === 'system'
            ? r.theme
            : DEFAULTS.theme,
        language: LOCALES.includes(r.language as Locale)
          ? (r.language as Locale)
          : DEFAULTS.language,
        sidebarCollapsed:
          typeof r.sidebarCollapsed === 'boolean' ? r.sidebarCollapsed : DEFAULTS.sidebarCollapsed,
        density: DENSITIES.includes(r.density as DensityPreference)
          ? (r.density as DensityPreference)
          : DEFAULTS.density,
      };
    }
  } catch {
    // dữ liệu hỏng hoặc storage bị chặn: dùng mặc định
  }
  return { ...DEFAULTS };
}

export function writePreferences(p: Preferences): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: VERSION, ...p }));
  } catch {
    // storage bị chặn: preference chỉ có hiệu lực trong phiên
  }
}

export function updatePreferences(patch: Partial<Preferences>): Preferences {
  const next = { ...readPreferences(), ...patch };
  writePreferences(next);
  return next;
}

/** P2: preference đổi ở cửa sổ khác thì cửa sổ này nhận (sự kiện `storage` chỉ bắn ở cửa sổ khác). */
export function onPreferencesChangedElsewhere(fn: (p: Preferences) => void): () => void {
  const h = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) fn(readPreferences());
  };
  addEventListener('storage', h);
  return () => removeEventListener('storage', h);
}
