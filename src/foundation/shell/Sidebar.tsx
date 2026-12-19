import { useState } from 'react';
import clsx from 'clsx';
import { ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { NavLink, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { IconButton } from '../ui/action/IconButton';
import { Tooltip } from '../ui/overlay/Tooltip';
import type { NavNode, NavSection } from '../platform/registry';

export interface SidebarProps {
  navigation: NavSection[];
  collapsed: boolean;
  /** Có thì hiện nút thu gọn/mở rộng (desktop). */
  onToggleCollapsed?: () => void;
  /** Gọi khi chọn một mục (mobile đóng overlay). */
  onNavigate?: () => void;
  /** Hồ sơ người dùng ở cuối sidebar (wireframe §2.1). */
  user?: { name: string };
  onSignOut?: () => void;
}

const firstTo = (n: NavNode): string | undefined =>
  n.to ?? n.children.map(firstTo).find((t) => t !== undefined);

const containsPath = (n: NavNode, path: string): boolean =>
  (n.to !== undefined &&
    (n.to === '/' ? path === '/' : path === n.to || path.startsWith(`${n.to}/`))) ||
  n.children.some((c) => containsPath(c, path));

const indent = ['', 'pl-9', 'pl-12'] as const;
const rowBase =
  'flex min-h-10 w-full items-center gap-3 rounded-md border-l-2 px-3 text-left text-sm';

function Row({
  node,
  level,
  collapsed,
  onNavigate,
}: { node: NavNode; level: number } & Pick<SidebarProps, 'collapsed' | 'onNavigate'>) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const label = t(node.labelKey, { ns: node.namespace });
  const hasChildren = node.children.length > 0;
  const [open, setOpen] = useState(() => containsPath(node, pathname));
  const Icon = node.icon;
  const body = (
    <>
      {level === 1 &&
        (Icon ? (
          <Icon aria-hidden className="size-5 shrink-0" />
        ) : (
          <span
            aria-hidden
            className="grid size-5 shrink-0 place-items-center text-sm font-semibold"
          >
            {label.charAt(0)}
          </span>
        ))}
      <span data-truncate className={collapsed ? 'sr-only' : 'min-w-0 flex-1 truncate'}>
        {label}
      </span>
    </>
  );
  const cls = clsx(rowBase, collapsed && 'justify-center px-0', !collapsed && indent[level - 1]);
  const idle = 'border-transparent text-text-secondary hover:bg-canvas hover:text-text';
  // aria-current do NavLink đặt; không dùng className dạng hàm vì Radix Slot (Tooltip asChild) làm hỏng nó.
  const active =
    'aria-[current=page]:border-row-selected-indicator aria-[current=page]:bg-canvas aria-[current=page]:text-text aria-[current=page]:font-medium';

  if (hasChildren && !collapsed) {
    const listId = `nav-${node.id}`;
    return (
      <li>
        <Tooltip content={label} truncatedOnly side="right">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setOpen(!open)}
            className={clsx(
              cls,
              containsPath(node, pathname) ? 'border-transparent text-text font-medium' : idle,
            )}
          >
            {body}
            <ChevronDown aria-hidden className={clsx('size-4 shrink-0', open && 'rotate-180')} />
          </button>
        </Tooltip>
        <ul id={listId} hidden={!open} className="mt-0.5 flex flex-col gap-0.5">
          {node.children.map((c) => (
            <Row
              key={c.id}
              node={c}
              level={level + 1}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      </li>
    );
  }
  const to = firstTo(node);
  if (!to) return null;
  return (
    <li>
      <Tooltip content={label} truncatedOnly={!collapsed} side="right">
        <NavLink to={to} end={to === '/'} onClick={onNavigate} className={clsx(cls, idle, active)}>
          {body}
        </NavLink>
      </Tooltip>
    </li>
  );
}

/** SH-01: sinh từ registry, active theo URL (aria-current), scroll độc lập, tối đa 3 cấp. */
export function Sidebar({
  navigation,
  collapsed,
  onToggleCollapsed,
  onNavigate,
  user,
  onSignOut,
}: SidebarProps) {
  const { t } = useTranslation('shell');
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-border text-text flex h-14 shrink-0 items-center border-b px-4 text-base font-semibold">
        {t('pageSuffix')}
      </div>
      <nav aria-label={t('nav.label')} className="min-h-0 flex-1 overflow-y-auto py-2">
        {navigation.map((s, i) => {
          const name = t(`nav.groups.${s.group}`);
          return (
            <div
              key={s.group}
              role="group"
              aria-label={name}
              className={clsx('px-2', i > 0 && 'border-border mt-2 border-t pt-2')}
            >
              <p
                aria-hidden
                className={clsx(
                  'text-text-secondary truncate px-3 py-1 text-xs font-medium',
                  collapsed && 'sr-only',
                )}
              >
                {name}
              </p>
              <ul className="flex flex-col gap-0.5">
                {s.items.map((n) => (
                  <Row
                    key={n.id}
                    node={n}
                    level={1}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                  />
                ))}
              </ul>
            </div>
          );
        })}
      </nav>
      {user && onSignOut && (
        <div
          className={clsx(
            'border-border flex shrink-0 items-center gap-2 border-t p-2',
            collapsed && 'justify-center',
          )}
        >
          {!collapsed && (
            <NavLink
              to="/account"
              data-truncate
              title={user.name}
              className="text-text hover:bg-canvas aria-[current=page]:font-medium min-w-0 flex-1 truncate rounded-md px-1 py-1.5 text-sm"
            >
              {user.name}
            </NavLink>
          )}
          <IconButton
            label={t('user.signOut')}
            icon={<LogOut aria-hidden className="size-5" />}
            onClick={onSignOut}
          />
        </div>
      )}
      {onToggleCollapsed && (
        <div
          className={clsx(
            'border-border flex shrink-0 border-t p-2',
            collapsed ? 'justify-center' : 'justify-end',
          )}
        >
          <IconButton
            label={t(collapsed ? 'nav.expand' : 'nav.collapse')}
            icon={
              collapsed ? (
                <PanelLeftOpen aria-hidden className="size-5" />
              ) : (
                <PanelLeftClose aria-hidden className="size-5" />
              )
            }
            onClick={onToggleCollapsed}
          />
        </div>
      )}
    </div>
  );
}
