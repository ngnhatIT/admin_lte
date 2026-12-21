import clsx from 'clsx';
import * as RD from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '../../ui/action/buttonStyles';
import { useReturnFocus } from '../../ui/overlay/useReturnFocus';
import type { Tab } from './model';
import type { useWorkspace } from './useWorkspace';

type Workspace = ReturnType<typeof useWorkspace>;

function useLabel(labels: Record<string, string>) {
  const { t } = useTranslation();
  return (tab: Tab) =>
    labels[tab.identity] ??
    `${t(tab.title.key, { ns: tab.title.namespace })}${tab.resourceId ? ` · ${tab.resourceId}` : ''}`;
}

/** Tab là link tới URL của chính nó (URL là nguồn sự thật), nên mở/đóng bằng bàn phím như link và nút thường. */
export function TabBar({ ws }: { ws: Workspace }) {
  const { t } = useTranslation('shell');
  const label = useLabel(ws.labels);
  const closable = ws.tabs.filter((x) => !x.fixed);
  const returnFocus = useReturnFocus(ws.overflow !== null, false);
  const navRef = useRef<HTMLElement>(null);
  const closing = useRef<{ identity: string; index: number } | null>(null);
  // A1 (2.4.3): tab vừa đóng biến mất cùng nút đang focus; chuyển focus sang tab kế (hoặc tab trước).
  useEffect(() => {
    const c = closing.current;
    if (!c || ws.tabs.some((x) => x.identity === c.identity)) return;
    closing.current = null;
    const links = navRef.current?.querySelectorAll<HTMLElement>('li > a');
    links?.[Math.min(c.index, links.length - 1)]?.focus();
  }, [ws.tabs]);
  if (ws.tabs.length === 0) return null;

  return (
    <>
      <nav
        ref={navRef}
        aria-label={t('workspace.label')}
        className="border-border bg-surface shrink-0 overflow-x-auto border-b"
      >
        <ul className="flex min-w-max">
          {ws.tabs.map((tab) => {
            const active = tab.identity === ws.activeIdentity;
            return (
              <li
                key={tab.identity}
                className={clsx(
                  'border-border flex items-center border-r',
                  // DS-13: nền row-selected chênh ít so với surface nên thêm vạch chỉ báo dưới tab đang chọn.
                  active
                    ? 'bg-row-selected text-text shadow-[inset_0_-2px_0_var(--row-selected-indicator)]'
                    : 'text-text-secondary hover:bg-row-hover',
                )}
              >
                <Link
                  to={tab.url}
                  aria-current={active ? 'page' : undefined}
                  // UX-07: tên tab bị cắt vẫn đọc được đủ.
                  title={label(tab)}
                  className={clsx(
                    'flex h-10 max-w-56 items-center truncate px-3 text-sm',
                    active && 'font-medium',
                    tab.fixed ? '' : 'pr-1',
                  )}
                >
                  <span className="truncate">{label(tab)}</span>
                </Link>
                {!tab.fixed && (
                  <button
                    type="button"
                    aria-label={t('workspace.close', { name: label(tab) })}
                    onClick={() => {
                      closing.current = { identity: tab.identity, index: ws.tabs.indexOf(tab) };
                      ws.closeTab(tab.identity);
                    }}
                    className="hover:bg-surface-muted mr-1 inline-flex size-7 items-center justify-center rounded-md"
                  >
                    <X aria-hidden className="size-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
      <RD.Root open={ws.overflow !== null} onOpenChange={(o) => !o && ws.resolveOverflow(null)}>
        <RD.Portal>
          <RD.Overlay className="bg-scrim fixed inset-0 z-50" />
          <RD.Content
            aria-modal="true"
            onCloseAutoFocus={returnFocus}
            className="border-border bg-surface text-text fixed top-1/2 left-1/2 z-50 flex max-h-[80dvh] w-[min(32rem,92vw)] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-xl border p-6 shadow-lg"
          >
            <RD.Title className="text-lg font-semibold">
              {t('workspace.full.title', { max: ws.maxTabs })}
            </RD.Title>
            <RD.Description className="text-text-secondary text-sm">
              {t('workspace.full.description', {
                name: ws.overflow ? label(ws.overflow) : '',
              })}
            </RD.Description>
            <ul className="flex flex-col gap-2 overflow-auto">
              {closable.map((tab) => (
                <li key={tab.identity}>
                  <button
                    type="button"
                    onClick={() => ws.resolveOverflow(tab.identity)}
                    className={clsx(buttonClasses('secondary', 'lg', false), 'w-full')}
                  >
                    <span className="min-w-0 flex-1 truncate text-left">{label(tab)}</span>
                    <span className="text-text-secondary shrink-0 font-normal">
                      {t('workspace.full.close')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <RD.Close className={clsx(buttonClasses('secondary', 'md', false), 'self-end')}>
              {t('workspace.full.cancel')}
            </RD.Close>
          </RD.Content>
        </RD.Portal>
      </RD.Root>
    </>
  );
}
