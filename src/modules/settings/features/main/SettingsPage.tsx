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
import { cardCls } from '@/foundation/ui/display/cardStyles';
import { RadioGroup } from '@/foundation/ui/input/RadioGroup';

const THEMES: ThemePreference[] = ['light', 'dark', 'system'];
// Tên ngôn ngữ luôn viết bằng chính ngôn ngữ đó để nhận ra dù đang ở ngôn ngữ nào.
const LANGUAGE_NAMES: Record<Locale, string> = { vi: 'Tiếng Việt', ja: '日本語', en: 'English' };
const box = `${cardCls} p-4`;

export default function SettingsPage() {
  const { t } = useTranslation('settings');
  const [theme, setThemeState] = useState(getTheme);
  const [density, setDensityState] = useState(() => readPreferences().density);
  const [saved, setSaved] = useState(false);
  const language = getLanguage();

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-text text-xl font-semibold">{t('title')}</h1>
      <div className="grid items-start gap-5 md:grid-cols-3">
        <RadioGroup
          className={box}
          label={t('theme.label')}
          value={theme}
          onValueChange={(v) => {
            setTheme(v as ThemePreference);
            setThemeState(v as ThemePreference);
          }}
          options={THEMES.map((v) => ({ value: v, label: t(`theme.${v}`) }))}
        />
        <RadioGroup
          className={box}
          label={t('language.label')}
          value={language}
          onValueChange={(v) => void setLanguage(v as Locale)}
          options={LOCALES.map((v) => ({ value: v, label: LANGUAGE_NAMES[v] }))}
        />
        <div className={`${box} flex flex-col gap-2`}>
          <RadioGroup
            label={t('density.label')}
            value={density}
            onValueChange={(v) => {
              updatePreferences({ density: v as DensityPreference });
              setDensityState(v as DensityPreference);
              setSaved(true);
            }}
            options={DENSITIES.map((v) => ({ value: v, label: t(`density.${v}`) }))}
          />
          {/* Theme và ngôn ngữ đổi ngay trước mắt; mật độ chỉ thấy ở bảng nên cần lời xác nhận. */}
          <p role="status" className="text-text-secondary min-h-5 text-sm">
            {saved ? t('density.saved') : ''}
          </p>
        </div>
      </div>
    </div>
  );
}
