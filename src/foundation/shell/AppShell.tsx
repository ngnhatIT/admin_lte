import { useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import * as RD from '@radix-ui/react-dialog';
import { openerElement } from '../ui/overlay';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { readPreferences, updatePreferences } from '../platform/preferences';
import type { NavNode, NavSection } from '../platform/registry';
import type { FixedTab } from '../platform/registry';
import type { Tab } from './workspace/model';
import { CommandPalette, type PaletteMode } from './CommandPalette';
import { Breadcrumb } from './Breadcrumb';
import { Footer } from './Footer';
import { Header } from './Header';
import { leaves } from './navFilter';
import { Sidebar, type Shortcuts } from './Sidebar';
import { useBreakpoint } from './useBreakpoint';
import { useFocusRescue, useRouteFocus, useTabScroll } from './useFocusRescue';
import { useBreadcrumbs, useDocumentTitle } from './useBreadcrumbs';
import { GuardDialog, KeepAlive, TabBar, useWorkspace, WorkspaceProvider } from './workspace';

export interface AppShellProps {
  navigation: NavSection[];
  titlePrefix?: string;
  showMockBadge?: boolean;
  user?: { name: string; avatarUrl?: string };
  onSignOut?: () => void;
  /** Hiện ở footer. */
  version?: string;
  /** Có thì ô tìm kiếm ở header gửi tới trang kết quả này (vd. q => `/search?q=…`). */
  searchTo?: (q: string) => string;
  /** Hành động module đặt trên header (vd. chuông thông báo). */
  headerActions?: ReactNode;
  /** Yêu thích / Gần đây cho sidebar và bảng lệnh. */
  shortcuts?: Shortcuts;
  /** WS-07: tắt thanh tab theo cấu hình project; URL và dirty guard vẫn hoạt động. */
  workspace?: {
    enabled?: boolean;
    fixedTabs?: readonly FixedTab[];
    maxTabs?: number;
    maxMounted?: number;
    scope?: string;
    resolve?: (url: string) => Tab | null;
  };
}

const mainEl = () => document.getElementById('main');

/** AR-03: không import module/adapter; nhận menu đã sinh và render route con qua <Outlet />. */
export function AppShell({
  navigation,
  titlePrefix,
  showMockBadge,
  user,
  onSignOut,
  version = '0.0.0',
  searchTo,
  headerActions,
  shortcuts,
  workspace,
}: AppShellProps) {
  const { t } = useTranslation('shell');
  const navigate = useNavigate();
  const paletteExtra = useMemo(
    () =>
      shortcuts
        ? [
            ...shortcuts.favorites.map((s) => ({ ...s, hint: t('nav.favorites') })),
            ...shortcuts.recent.map((s) => ({ ...s, hint: t('nav.recent') })),
          ]
        : [],
    [shortcuts, t],
  );
  const routeCrumbs = useBreadcrumbs();
  // Kiểu AdminLTE: "Trang chủ / Trang" ở phải tiêu đề; Tổng quan chỉ có một mục nên Breadcrumb tự ẩn.
  const [palette, setPalette] = useState<PaletteMode>(null);
  const bp = useBreakpoint();
  const [pref, setPref] = useState(() => readPreferences().sidebarCollapsed);
  const [menuOpen, setMenuOpen] = useState(false);
  // P2: xoay máy/đổi cỡ cửa sổ khỏi mobile thì đóng drawer, quay lại mobile không tự mở lại.
  if (bp !== 'mobile' && menuOpen) setMenuOpen(false);
  // Không có Dialog.Trigger nên tự trả focus về nút đã mở menu.
  const opener = useRef<Element | null>(null);
  useDocumentTitle(titlePrefix);
  useFocusRescue(mainEl);
  useRouteFocus(mainEl);
  const ws = useWorkspace(workspace ?? {});
  // P2: liên kết breadcrumb mở lại tab đang có bằng đúng URL (giữ bộ lọc của danh sách).
  const tabUrl = (to: string) => ws.tabs.find((x) => x.url.split('?')[0] === to)?.url ?? to;
  const crumbs = (
    routeCrumbs[0] && routeCrumbs[0].to !== '/'
      ? [{ label: t('home'), to: '/' }, ...routeCrumbs]
      : routeCrumbs
  ).map((c) => (c.to ? { ...c, to: tabUrl(c.to) } : c));
  useTabScroll(mainEl, ws.activeIdentity);
  // Menu mở lại tab bằng đúng URL (kèm filter) đang có của tab, nên không cần ghi đè URL sau khi đã điều hướng.
  const nav = useMemo(() => {
    const urlOf = (to: string) => ws.tabs.find((t) => t.url.split('?')[0] === to)?.url ?? to;
    const map = (n: NavNode): NavNode => ({
      ...n,
      to: n.to && urlOf(n.to),
      children: n.children.map(map),
    });
    return navigation.map((s) => ({ ...s, items: s.items.map(map) }));
  }, [navigation, ws.tabs]);

  // Tablet luôn thu gọn; chỉ desktop có nút đổi và lưu preference.
  const collapsed = bp !== 'desktop' || pref;
  const toggle = () => {
    setPref(!pref);
    updatePreferences({ sidebarCollapsed: !pref });
  };
  const skip = (e: MouseEvent) => {
    e.preventDefault();
    document.getElementById('main')?.focus();
  };

  return (
    <div className="bg-canvas text-text flex h-dvh">
      <a
        href="#main"
        onClick={skip}
        className="bg-surface text-text border-control-border sr-only rounded-md border px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[70]"
      >
        {t('skip')}
      </a>
      <CommandPalette
        navigation={nav}
        extra={paletteExtra}
        mode={palette}
        onModeChange={setPalette}
      />
      {bp !== 'mobile' && (
        <div className={clsx('bg-sidebar shrink-0', collapsed ? 'w-16' : 'w-62')}>
          <Sidebar
            navigation={nav}
            collapsed={collapsed}
            onToggleCollapsed={bp === 'desktop' ? toggle : undefined}
            user={user}
            shortcuts={shortcuts}
          />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          showMockBadge={showMockBadge}
          onOpenSearch={() => setPalette('palette')}
          onSearch={searchTo && ((q) => void navigate(searchTo(q)))}
          actions={headerActions}
          user={user}
          onSignOut={onSignOut && (() => ws.askSignOut(onSignOut))}
          showSettings={navigation.some((s) =>
            s.items.some((n) => leaves(n).some((l) => l.to?.split('?')[0] === '/settings')),
          )}
          onOpenMenu={
            bp === 'mobile'
              ? () => {
                  opener.current = openerElement();
                  setMenuOpen(true);
                }
              : undefined
          }
          menuOpen={menuOpen}
        />
        {workspace?.enabled !== false && <TabBar ws={ws} />}
        {/* SH-06: 100% chiều rộng còn lại, chỉ padding 24px, không max-width. */}
        <main
          id="main"
          tabIndex={-1}
          className="min-h-0 flex-1 overflow-auto p-4 outline-none md:p-6"
        >
          <WorkspaceProvider store={ws.store} guard={ws.guardApi} setLabel={ws.setLabel}>
            {/* Dưới 640px không đủ chỗ cho breadcrumb một dòng (UX-07); tiêu đề trang nằm ở page header */}
            <div className="mb-3 hidden min-w-0 justify-end sm:flex">
              <Breadcrumb items={crumbs} />
            </div>
            <KeepAlive ws={ws} />
          </WorkspaceProvider>
          <GuardDialog ws={ws} />
        </main>
        <Footer version={version} />
      </div>
      {bp === 'mobile' && (
        <RD.Root open={menuOpen} onOpenChange={setMenuOpen}>
          <RD.Portal>
            <RD.Overlay className="bg-scrim fixed inset-0 z-50" />
            <RD.Content
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                (opener.current as HTMLElement | null)?.focus();
              }}
              aria-describedby={undefined}
              className="bg-sidebar fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] shadow-lg"
            >
              <RD.Title className="sr-only">{t('nav.mobileTitle')}</RD.Title>
              <Sidebar
                navigation={nav}
                collapsed={false}
                onNavigate={() => setMenuOpen(false)}
                user={user}
                shortcuts={shortcuts}
              />
              <RD.Close
                aria-label={t('nav.close')}
                className="text-sidebar-fg-muted hover:bg-sidebar-hover focus-visible:outline-focus-on-dark absolute top-2.5 right-3 inline-flex size-9 items-center justify-center rounded-lg"
              >
                <X aria-hidden className="size-5" />
              </RD.Close>
            </RD.Content>
          </RD.Portal>
        </RD.Root>
      )}
    </div>
  );
}
