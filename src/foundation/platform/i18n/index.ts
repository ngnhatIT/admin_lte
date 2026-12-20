// PC-21: i18next, namespace theo module, fallback EN. Core do agent chính giữ; formatter và chẩn đoán thêm ở file khác.
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { recordMissingKey } from './diagnostics';
import {
  LOCALES,
  onPreferencesChangedElsewhere,
  readPreferences,
  updatePreferences,
  type Locale,
} from '../preferences';

export { i18n, LOCALES };
export type { Locale };
export { commonLocales } from './locales/common';
export { auditFallbacks, clearMissingKeys, getMissingKeys } from './diagnostics';
export {
  DEFAULT_TIME_ZONE,
  EMPTY,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  useFormat,
} from './format';

export function initI18n(): void {
  const lng = readPreferences().language;
  void i18n.use(initReactI18next).init({
    lng,
    fallbackLng: 'en',
    defaultNS: 'common',
    ns: ['common'],
    resources: {},
    initAsync: false,
    interpolation: { escapeValue: false },
    returnNull: false,
    // PC-21: ghi key thiếu ở dev/test
    saveMissing: import.meta.env.DEV,
    missingKeyHandler: (lngs, ns, key) => recordMissingKey(lngs, ns, key),
  });
  document.documentElement.lang = lng;
  onPreferencesChangedElsewhere((p) => {
    if (p.language === i18n.language) return;
    void i18n.changeLanguage(p.language);
    document.documentElement.lang = p.language;
  });
}

/** Đăng ký chuỗi của một namespace (module hoặc foundation). Gọi từ composition root. */
export function addModuleResources(
  namespace: string,
  bundles: Partial<Record<Locale, Record<string, unknown>>>,
): void {
  for (const [lng, res] of Object.entries(bundles)) {
    i18n.addResourceBundle(lng, namespace, res, true, true);
  }
}

export function getLanguage(): Locale {
  return (LOCALES.includes(i18n.language as Locale) ? i18n.language : 'vi') as Locale;
}

export async function setLanguage(l: Locale): Promise<void> {
  await i18n.changeLanguage(l);
  document.documentElement.lang = l;
  updatePreferences({ language: l });
}
