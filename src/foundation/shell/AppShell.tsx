import { useMemo, useRef, useState, type MouseEvent } from 'react';
import * as RD from '@radix-ui/react-dialog';
import { openerElement } from '../ui/overlay';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { readPreferences, updatePreferences } from '../platform/preferences';
import type { NavNode, NavSection } from '../platform/registry';
import type { FixedTab } from '../platform/registry';
import type { Tab } from './workspace/model';
import { CommandPalette } from './CommandPalette';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { useBreakpoint } from './useBreakpoint';
import { useDocumentTitle } from './useBreadcrumbs';
import { GuardDialog, KeepAlive, TabBar, useWorkspace, WorkspaceProvider } from './workspace';

export interface AppShellProps {
  navigation: NavSection[];
  titlePrefix?: string;
  showMockBadge?: boolean;
  user?: { name: string };
  onSignOut?: () => void;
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

/** AR-03: không import module/adapter; nhận menu đã sinh và render route con qua <Outlet />. */
export function AppShell({
  navigation,
  titlePrefix,
  showMockBadge,
  user,
  onSignOut,
  workspace,
}: AppShellProps) {
  const { t } = useTranslation('shell');
  const bp = useBreakpoint();
  const [pref, setPref] = useState(() => readPreferences().sidebarCollapsed);
  const [menuOpen, setMenuOpen] = useState(false);
  // Không có Dialog.Trigger nên tự trả focus về nút đã mở menu.
  const opener = useRef<Element | null>(null);
  useDocumentTitle(titlePrefix);
  const ws = useWorkspace(workspace ?? {});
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
      <CommandPalette navigation={nav} />
      {bp !== 'mobile' && (
        <div
          className={clsx(
            'border-border bg-surface-muted shrink-0 border-r',
            collapsed ? 'w-16' : 'w-62',
          )}
        >
          <Sidebar
            navigation={nav}
            collapsed={collapsed}
            onToggleCollapsed={bp === 'desktop' ? toggle : undefined}
            user={user}
            onSignOut={onSignOut}
          />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          showMockBadge={showMockBadge}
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
            <KeepAlive ws={ws} />
          </WorkspaceProvider>
          <GuardDialog ws={ws} />
        </main>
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
              className="border-border bg-surface-muted text-text fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r shadow-lg"
            >
              <RD.Title className="sr-only">{t('nav.mobileTitle')}</RD.Title>
              <Sidebar
                navigation={nav}
                collapsed={false}
                onNavigate={() => setMenuOpen(false)}
                user={user}
                onSignOut={onSignOut}
              />
              <RD.Close
                aria-label={t('nav.close')}
                className="text-text-secondary hover:bg-surface-muted absolute top-2.5 right-3 inline-flex size-9 items-center justify-center rounded-lg"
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
