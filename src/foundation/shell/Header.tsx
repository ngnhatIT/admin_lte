import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  LogOut,
  Maximize,
  Menu,
  Minimize,
  Monitor,
  Moon,
  Search,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { IconButton } from '../ui/action/IconButton';
import { Select } from '../ui/input/Select';
import { Avatar } from '../ui/display/Avatar';
import { MockBadge } from '../ui/display/MockBadge';
import { DropdownMenu } from '../ui/overlay/DropdownMenu';
import { setTheme, getTheme } from '../design-system/theme';
import { getLanguage, setLanguage, LOCALES, type Locale } from '../platform/i18n';
import type { ThemePreference } from '../platform/preferences';

export interface HeaderProps {
  showMockBadge?: boolean;
  /** Có thì hiện nút menu (mobile). */
  onOpenMenu?: () => void;
  menuOpen?: boolean;
  /** Ô tìm kiếm mở bảng lệnh (SH-02 v1.4). */
  onOpenSearch?: () => void;
  /** Có thì ô tìm kiếm là ô nhập: Enter mở trang kết quả; Ctrl+K vẫn mở bảng lệnh (design §5.1). */
  onSearch?: (q: string) => void;
  /** Hành động của module (vd. chuông thông báo), đặt trước ngôn ngữ. */
  actions?: ReactNode;
  user?: { name: string; avatarUrl?: string };
  onSignOut?: () => void;
  /** R4: ẩn mục Cài đặt khi người dùng không có quyền mở trang đó. Mặc định hiện. */
  showSettings?: boolean;
}

const THEMES: ThemePreference[] = ['light', 'dark', 'system'];
const ICONS = { light: Sun, dark: Moon, system: Monitor };
// Tên ngôn ngữ luôn viết bằng chính ngôn ngữ đó để nhận ra dù đang ở ngôn ngữ nào.
const LANGUAGE_NAMES: Record<Locale, string> = { vi: 'Tiếng Việt', ja: '日本語', en: 'English' };
const languageOptions = LOCALES.map((l) => ({ value: l, label: LANGUAGE_NAMES[l] }));
const LANGUAGE_CODES: Record<Locale, string> = { vi: 'VI', ja: 'JA', en: 'EN' };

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

/** Ẩn khi trình duyệt không có Fullscreen API (vd. Safari iPhone); Esc thoát thì nhãn đổi theo. */
function FullscreenToggle() {
  const { t } = useTranslation('shell');
  const [on, setOn] = useState(() => !!document.fullscreenElement);
  useEffect(() => {
    const sync = () => setOn(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  if (!document.fullscreenEnabled) return null;
  const Icon = on ? Minimize : Maximize;
  return (
    <IconButton
      label={t(on ? 'header.exitFullscreen' : 'header.fullscreen')}
      icon={<Icon aria-hidden className="size-5" />}
      onClick={() =>
        void (on ? document.exitFullscreen() : document.documentElement.requestFullscreen())
      }
    />
  );
}

function UserMenu({
  user,
  onSignOut,
  showSettings = true,
}: Required<Pick<HeaderProps, 'user' | 'onSignOut'>> & Pick<HeaderProps, 'showSettings'>) {
  const { t } = useTranslation('shell');
  return (
    // modal={false}: "Đăng xuất" mở hộp thoại xác nhận; menu modal đóng cùng lúc sẽ để body kẹt pointer-events: none.
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className="hover:bg-surface-muted flex h-10 max-w-56 items-center gap-2 rounded-md px-1.5">
        <Avatar name={user.name} src={user.avatarUrl} size="sm" />
        <span className="sr-only min-w-0 truncate text-sm lg:not-sr-only">{user.name}</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" className="max-w-72">
        <DropdownMenu.Label className="truncate" title={user.name}>
          {user.name}
        </DropdownMenu.Label>
        <DropdownMenu.Item asChild>
          <Link to="/account">
            <User aria-hidden className="size-4" />
            {t('user.profile')}
          </Link>
        </DropdownMenu.Item>
        {showSettings && (
          <DropdownMenu.Item asChild>
            <Link to="/settings">
              <Settings aria-hidden className="size-4" />
              {t('user.settings')}
            </Link>
          </DropdownMenu.Item>
        )}
        <DropdownMenu.Separator />
        <DropdownMenu.Item onSelect={onSignOut}>
          <LogOut aria-hidden className="size-4" />
          {t('user.signOut')}
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

/** SH-02 (v1.4): global action — tìm kiếm, toàn màn hình, ngôn ngữ, giao diện, menu người dùng. */
export function Header({
  showMockBadge,
  onOpenMenu,
  menuOpen,
  onOpenSearch,
  onSearch,
  actions,
  user,
  onSignOut,
  showSettings,
}: HeaderProps) {
  const { t } = useTranslation('shell');
  const [q, setQ] = useState('');
  const language = getLanguage();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) onSearch?.(q.trim());
  };
  return (
    <header className="border-border bg-surface shadow-card relative z-10 flex h-14 shrink-0 items-center gap-3 border-b px-4 max-sm:gap-2 max-sm:px-2">
      {onOpenMenu && (
        <IconButton
          label={t('nav.open')}
          aria-expanded={menuOpen ?? false}
          icon={<Menu aria-hidden className="size-5" />}
          onClick={onOpenMenu}
        />
      )}
      {onSearch ? (
        // input type=text (không phải search) để không trùng vai trò searchbox của ô lọc trong grid.
        <form role="search" onSubmit={submit} className="hidden sm:block md:w-72">
          <label className="border-control-border bg-canvas text-text-secondary focus-within:outline-focus flex h-9 focus-within:outline-2 focus-within:outline-offset-2 items-center gap-2 rounded-md border px-2.5 text-sm">
            <Search aria-hidden className="size-4 shrink-0" />
            <span className="sr-only">{t('header.searchField')}</span>
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('header.searchPlaceholder')}
              className="text-text placeholder:text-placeholder min-w-0 flex-1 bg-transparent outline-none"
            />
          </label>
        </form>
      ) : (
        onOpenSearch && (
          <button
            type="button"
            aria-keyshortcuts="Control+K"
            onClick={onOpenSearch}
            className="border-control-border bg-canvas text-text-secondary hover:bg-surface-muted hidden h-9 sm:flex items-center gap-2 rounded-md border px-2.5 text-sm md:w-64"
          >
            <Search aria-hidden className="size-4 shrink-0" />
            <span className="sr-only flex-1 text-left md:not-sr-only">{t('header.search')}</span>
            <kbd aria-hidden className="hidden font-sans text-xs md:block">
              Ctrl K
            </kbd>
          </button>
        )
      )}
      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        {showMockBadge && <MockBadge />}
        {actions}
        {/* Bọc ngoài vì class display của IconButton đè `hidden`. */}
        <span className="hidden sm:contents">
          <FullscreenToggle />
        </span>
        {/* Dưới 640px: ô ngôn ngữ chỉ hiện mã (tên đầy đủ vẫn có cho screen reader), bỏ nút tìm kiếm và toàn màn hình để header không tràn ở 320px (AC-29). */}
        <Select
          label={t('header.language')}
          className="w-14 max-sm:[&_button]:gap-1 max-sm:[&_button]:px-2 sm:w-36 [&>label]:sr-only"
          valueLabel={
            <>
              <span aria-hidden className="sm:hidden">
                {LANGUAGE_CODES[language]}
              </span>
              <span className="max-sm:sr-only">{LANGUAGE_NAMES[language]}</span>
            </>
          }
          options={languageOptions}
          value={language}
          onValueChange={(v) => void setLanguage(v as Locale)}
        />
        <ThemeToggle />
        {user && onSignOut && (
          <UserMenu user={user} onSignOut={onSignOut} showSettings={showSettings} />
        )}
      </div>
    </header>
  );
}
