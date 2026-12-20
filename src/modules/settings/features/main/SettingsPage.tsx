// Settings: tùy chọn cá nhân của thiết bị này (theme, ngôn ngữ, mật độ). Áp dụng ngay, không có nút Lưu (PC-19).
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getTheme, setTheme } from '@/foundation/design-system/theme';
import { getLanguage, LOCALES, setLanguage, type Locale } from '@/foundation/platform/i18n';
import {
  DENSITIES,
  readPreferences,
  updatePreferences,
  type DensityPreference,
  type ThemePreference,
} from '@/foundation/platform/preferences';
import { RadioGroup } from '@/foundation/ui/input/RadioGroup';

const THEMES: ThemePreference[] = ['light', 'dark', 'system'];
// Tên ngôn ngữ luôn viết bằng chính ngôn ngữ đó để nhận ra dù đang ở ngôn ngữ nào.
const LANGUAGE_NAMES: Record<Locale, string> = { vi: 'Tiếng Việt', ja: '日本語', en: 'English' };

export default function SettingsPage() {
  const { t } = useTranslation('settings');
  const [theme, setThemeState] = useState(getTheme);
  const [density, setDensityState] = useState(() => readPreferences().density);
  const language = getLanguage();

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-text text-xl font-semibold">{t('title')}</h1>
      <div className="grid items-start gap-5 md:grid-cols-3 [&>*]:border-border [&>*]:bg-surface [&>*]:shadow-card [&>*]:rounded-lg [&>*]:border [&>*]:p-4">
        <RadioGroup
          label={t('theme.label')}
          value={theme}
          onValueChange={(v) => {
            setTheme(v as ThemePreference);
            setThemeState(v as ThemePreference);
          }}
          options={THEMES.map((v) => ({ value: v, label: t(`theme.${v}`) }))}
        />
        <RadioGroup
          label={t('language.label')}
          value={language}
          onValueChange={(v) => void setLanguage(v as Locale)}
          options={LOCALES.map((v) => ({ value: v, label: LANGUAGE_NAMES[v] }))}
        />
        <RadioGroup
          label={t('density.label')}
          value={density}
          onValueChange={(v) => {
            updatePreferences({ density: v as DensityPreference });
            setDensityState(v as DensityPreference);
          }}
          options={DENSITIES.map((v) => ({ value: v, label: t(`density.${v}`) }))}
        />
      </div>
    </div>
  );
}
