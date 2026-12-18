import { useState } from 'react';
import { Menu, Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '../ui/action/IconButton';
import { Select } from '../ui/input/Select';
import { MockBadge } from '../ui/display/MockBadge';
import { setTheme, getTheme } from '../design-system/theme';
import { getLanguage, setLanguage, LOCALES, type Locale } from '../platform/i18n';
import type { ThemePreference } from '../platform/preferences';
import { Breadcrumb } from './Breadcrumb';
import { useBreadcrumbs } from './useBreadcrumbs';

export interface HeaderProps {
  showMockBadge?: boolean;
  /** Có thì hiện nút menu (mobile). */
  onOpenMenu?: () => void;
  menuOpen?: boolean;
}

const THEMES: ThemePreference[] = ['light', 'dark', 'system'];
const ICONS = { light: Sun, dark: Moon, system: Monitor };
// Tên ngôn ngữ luôn viết bằng chính ngôn ngữ đó để nhận ra dù đang ở ngôn ngữ nào.
const LANGUAGE_NAMES: Record<Locale, string> = { vi: 'Tiếng Việt', ja: '日本語', en: 'English' };
const languageOptions = LOCALES.map((l) => ({ value: l, label: LANGUAGE_NAMES[l] }));

function ThemeToggle() {
  const { t } = useTranslation('shell');
  const [current, setCurrent] = useState(getTheme);
  const next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length] ?? 'light';
  const Icon = ICONS[current];
  return (
    <IconButton
      label={t('header.theme', { current: t(`theme.${current}`), next: t(`theme.${next}`) })}
      icon={<Icon aria-hidden className="size-5" />}
      onClick={() => {
        setTheme(next);
        setCurrent(next);
      }}
    />
  );
}

/** SH-02: chỉ global action. Không search/bell/user ở P0. */
export function Header({ showMockBadge, onOpenMenu, menuOpen }: HeaderProps) {
  const { t } = useTranslation('shell');
  const crumbs = useBreadcrumbs();
  return (
    <header className="border-border bg-surface flex h-14 shrink-0 items-center gap-3 border-b px-4">
      {onOpenMenu && (
        <IconButton
          label={t('nav.open')}
          aria-expanded={menuOpen ?? false}
          icon={<Menu aria-hidden className="size-5" />}
          onClick={onOpenMenu}
        />
      )}
      {/* Dưới 640px không đủ chỗ cho breadcrumb một dòng (UX-07); tiêu đề trang nằm ở page header */}
      <div className="hidden min-w-0 sm:block">
        <Breadcrumb items={crumbs} />
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {showMockBadge && <MockBadge />}
        <Select
          label={t('header.language')}
          className="w-36 [&>label]:sr-only"
          options={languageOptions}
          value={getLanguage()}
          onValueChange={(v) => void setLanguage(v as Locale)}
        />
        <ThemeToggle />
      </div>
    </header>
  );
}
