import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import clsx from 'clsx';
import { ChevronDown, History, PanelLeftClose, PanelLeftOpen, Search, Star } from 'lucide-react';
import { NavLink, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../ui/display/Avatar';
import { DropdownMenu } from '../ui/overlay/DropdownMenu';
import { Tooltip } from '../ui/overlay/Tooltip';
import type { NavNode, NavSection } from '../platform/registry';
import { filterNav, leaves, normalize } from './navFilter';

export interface SidebarProps {
  navigation: NavSection[];
  collapsed: boolean;
  /** Có thì hiện nút thu gọn/mở rộng (desktop). */
  onToggleCollapsed?: () => void;
  /** Gọi khi chọn một mục (mobile đóng overlay). */
  onNavigate?: () => void;
  /** Khối người dùng dưới logo, dẫn tới Hồ sơ (V2). Đăng xuất nằm ở menu người dùng trên header. */
  user?: { name: string; avatarUrl?: string };
  /** Yêu thích / Gần đây đã có nhãn (design §5.5). Ẩn khi thu gọn. */
  shortcuts?: Shortcuts;
}

export interface ShortcutLink {
  to: string;
  label: string;
}
export interface Shortcuts {
  favorites: ShortcutLink[];
  recent: ShortcutLink[];
}

const firstTo = (n: NavNode): string | undefined =>
  n.to ?? n.children.map(firstTo).find((t) => t !== undefined);

const containsPath = (n: NavNode, path: string): boolean =>
  (n.to !== undefined &&
    (n.to === '/' ? path === '/' : path === n.to || path.startsWith(`${n.to}/`))) ||
  n.children.some((c) => containsPath(c, path));

const indent = ['', 'pl-9', 'pl-12'] as const;
const rowBase = 'flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-left text-sm';
const idle = 'text-sidebar-fg-muted hover:bg-sidebar-hover hover:text-sidebar-fg';
// aria-current do NavLink đặt; không dùng className dạng hàm vì Radix Slot (Tooltip asChild) làm hỏng nó.
const active =
  'aria-[current=page]:bg-sidebar-active aria-[current=page]:text-sidebar-active-fg aria-[current=page]:font-medium';

const SideButton = ({ className, ...p }: ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    type="button"
    className={clsx(
      'text-sidebar-fg-muted hover:bg-sidebar-hover hover:text-sidebar-fg inline-flex size-9 items-center justify-center rounded-md',
      className,
    )}
    {...p}
  />
);

function Row({
  node,
  level,
  collapsed,
  forceOpen,
  onNavigate,
}: { node: NavNode; level: number; forceOpen: boolean } & Pick<
  SidebarProps,
  'collapsed' | 'onNavigate'
>) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const label = t(node.labelKey, { ns: node.namespace });
  const hasChildren = node.children.length > 0;
  const [inner, setOpen] = useState(() => containsPath(node, pathname));
  const open = inner || forceOpen;
  const Icon = node.icon;
  const inBranch = containsPath(node, pathname);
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

  if (hasChildren && collapsed) {
    // Thu gọn: mục cha mở flyout liệt kê các trang con (bàn phím: Enter/Space, mũi tên, Escape).
    return (
      <li>
        <DropdownMenu.Root>
          <Tooltip content={label} side="right">
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                className={clsx(cls, inBranch ? 'bg-sidebar-hover text-sidebar-fg' : idle)}
              >
                {body}
              </button>
            </DropdownMenu.Trigger>
          </Tooltip>
          <DropdownMenu.Content side="right" align="start">
            <DropdownMenu.Label>{label}</DropdownMenu.Label>
            {leaves(node).map((l) => (
              <DropdownMenu.Item key={l.id} asChild>
                <NavLink to={l.to!} end={l.to === '/'} onClick={onNavigate}>
                  {t(l.labelKey, { ns: l.namespace })}
                </NavLink>
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </li>
    );
  }
  if (hasChildren) {
    const listId = `nav-${node.id}`;
    return (
      <li>
        <Tooltip content={label} truncatedOnly side="right">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setOpen(!open)}
            className={clsx(cls, inBranch ? 'text-sidebar-fg font-medium' : idle)}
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
              forceOpen={forceOpen}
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

const Block = ({ children }: { children: ReactNode }) => (
  <div className="border-sidebar-border shrink-0 border-b px-2 py-2">{children}</div>
);

/** SH-01 + V2-01: sinh từ registry, active theo URL (aria-current), lọc menu, tối đa 3 cấp. */
export function Sidebar({
  navigation,
  collapsed,
  onToggleCollapsed,
  onNavigate,
  user,
  shortcuts,
}: SidebarProps) {
  const { t } = useTranslation('shell');
  const { t: tAny } = useTranslation();
  const [query, setQuery] = useState('');
  const q = collapsed ? '' : query;
  const shown = filterNav(navigation, q, (n) => tAny(n.labelKey, { ns: n.namespace }));
  const matchShortcut = (i: { label: string }) => normalize(i.label).includes(normalize(q.trim()));
  const shortcutHit =
    !collapsed && !!shortcuts && [...shortcuts.favorites, ...shortcuts.recent].some(matchShortcut);
  return (
    <div className="bg-sidebar text-sidebar-fg [&_:focus-visible]:outline-focus-on-dark flex h-full min-h-0 flex-col">
      <div
        className={clsx(
          'border-sidebar-border flex h-14 shrink-0 items-center gap-2 border-b px-4 text-base font-semibold',
          collapsed && 'justify-center px-0',
        )}
      >
        <span
          aria-hidden
          className="bg-solid-primary text-on-solid-primary grid size-7 place-items-center rounded-md text-sm font-bold"
        >
          E
        </span>
        <span className={collapsed ? 'sr-only' : undefined}>{t('pageSuffix')}</span>
      </div>
      {user && (
        <Block>
          <Tooltip content={user.name} side="right" truncatedOnly={!collapsed}>
            <NavLink
              to="/account"
              onClick={onNavigate}
              className={clsx(
                'hover:bg-sidebar-hover flex min-h-11 items-center gap-2 rounded-md px-1 text-sm',
                collapsed && 'justify-center',
              )}
            >
              <Avatar name={user.name} src={user.avatarUrl} size="sm" />
              <span data-truncate className={collapsed ? 'sr-only' : 'min-w-0 flex-1 truncate'}>
                {user.name}
              </span>
            </NavLink>
          </Tooltip>
        </Block>
      )}
      {!collapsed && (
        <Block>
          <label className="bg-sidebar-hover text-sidebar-fg-muted focus-within:outline-focus-on-dark flex h-9 items-center gap-2 rounded-md px-2 focus-within:outline-2 focus-within:outline-offset-2">
            <Search aria-hidden className="size-4 shrink-0" />
            <input
              type="search"
              aria-label={t('nav.filter')}
              placeholder={t('nav.filter')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Escape' || !query) return;
                e.stopPropagation();
                setQuery('');
              }}
              className="text-sidebar-fg placeholder:text-sidebar-fg-muted min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
        </Block>
      )}
      <nav aria-label={t('nav.label')} className="min-h-0 flex-1 overflow-y-auto py-2">
        {!collapsed &&
          shortcuts &&
          (['favorites', 'recent'] as const).map((g) => {
            const items = shortcuts[g].filter(matchShortcut);
            if (items.length === 0) return null;
            const name = t(`nav.${g}`);
            const Icon = g === 'favorites' ? Star : History;
            return (
              <div
                key={g}
                role="group"
                aria-label={name}
                className="mb-2 border-b border-sidebar-border px-2 pb-2"
              >
                <p
                  aria-hidden
                  className="text-sidebar-fg-muted truncate px-3 py-1 text-xs font-semibold tracking-wide uppercase"
                >
                  {name}
                </p>
                <ul className="flex flex-col gap-0.5">
                  {items.map((i) => (
                    <li key={i.to}>
                      <NavLink
                        to={i.to}
                        onClick={onNavigate}
                        title={i.label}
                        className={clsx(rowBase, idle, active)}
                      >
                        <Icon aria-hidden className="size-4 shrink-0" />
                        <span className="min-w-0 truncate">{i.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        {shown.length === 0 && !shortcutHit && (
          <p className="text-sidebar-fg-muted px-5 py-2 text-sm">{t('nav.noMatch')}</p>
        )}
        {shown.map((s, i) => {
          const name = t(`nav.groups.${s.group}`);
          return (
            <div
              key={s.group}
              role="group"
              aria-label={name}
              className={clsx('px-2', i > 0 && 'mt-2 pt-2')}
            >
              <p
                aria-hidden
                className={clsx(
                  'text-sidebar-fg-muted truncate px-3 py-1 text-xs font-semibold tracking-wide uppercase',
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
                    forceOpen={q !== ''}
                    onNavigate={onNavigate}
                  />
                ))}
              </ul>
            </div>
          );
        })}
      </nav>
      {onToggleCollapsed && (
        <div
          className={clsx(
            'border-sidebar-border flex shrink-0 border-t p-2',
            collapsed ? 'justify-center' : 'justify-end',
          )}
        >
          <SideButton
            aria-label={t(collapsed ? 'nav.expand' : 'nav.collapse')}
            onClick={onToggleCollapsed}
          >
            {collapsed ? (
              <PanelLeftOpen aria-hidden className="size-5" />
            ) : (
              <PanelLeftClose aria-hidden className="size-5" />
            )}
          </SideButton>
        </div>
      )}
    </div>
  );
}
