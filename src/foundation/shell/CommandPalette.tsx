import { useId, useMemo, useState } from 'react';
import * as RD from '@radix-ui/react-dialog';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useHotkey } from '../platform/hotkeys';
import type { NavSection } from '../platform/registry';
import { leaves, normalize as norm } from './navFilter';
import clsx from 'clsx';
import { controlHeight, fieldControlClasses } from '../ui/input/controlStyles';
import { overlayCls } from '../ui/overlay/styles';
import { useReturnFocus } from '../ui/overlay/useReturnFocus';

const KEYS = [
  ['mod+K', 'palette'],
  ['?', 'help'],
  ['/', 'search'],
  ['mod+S', 'save'],
  ['mod+Enter', 'submit'],
  ['Esc', 'close'],
] as const;

/** §2.2.4 (P1): Ctrl/Cmd+K đi tới trang trong menu đã lọc theo quyền; `?` mở bảng phím tắt. */
export type PaletteMode = 'palette' | 'help' | null;

export function CommandPalette({
  navigation,
  extra = [],
  mode,
  onModeChange: setMode,
}: {
  navigation: NavSection[];
  /** Yêu thích / Gần đây, hiện trước các trang trong menu; `hint` là tên nhóm. */
  extra?: { to: string; label: string; hint: string }[];
  /** State do AppShell giữ để ô tìm kiếm ở header mở được bảng lệnh. */
  mode: PaletteMode;
  onModeChange: (m: PaletteMode) => void;
}) {
  const { t } = useTranslation('shell');
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();
  const returnFocus = useReturnFocus(mode !== null, false);

  useHotkey('mod+k', () => (mode === 'palette' ? close() : setMode('palette'), true));
  // Dọn khi đóng để lần mở sau (phím tắt hoặc nút header) bắt đầu từ ô trống.
  const close = () => {
    setMode(null);
    setQ('');
    setActive(0);
  };
  useHotkey('?', () => (setMode('help'), true));

  const items = useMemo(() => {
    const pages = navigation
      .flatMap((s) => s.items.flatMap(leaves))
      .map((n) => ({ to: n.to!, label: t(n.labelKey, { ns: n.namespace }), hint: '' }));
    // Một bản ghi vừa yêu thích vừa gần đây chỉ hiện một lần.
    const seen = new Set<string>();
    return [...extra, ...pages].filter((i) => !seen.has(i.to) && seen.add(i.to));
  }, [navigation, extra, t]);
  const shown = items.filter((i) => norm(i.label).includes(norm(q.trim())));
  // Mục đang chọn bằng mũi tên phải luôn nằm trong vùng nhìn thấy của danh sách cuộn.
  const move = (n: number) => {
    setActive(n);
    document.getElementById(`${listId}-${n}`)?.scrollIntoView({ block: 'nearest' });
  };
  const go = (to: string) => {
    close();
    void navigate(to);
  };

  return (
    <RD.Root open={mode !== null} onOpenChange={(o) => !o && close()}>
      <RD.Portal>
        <RD.Overlay className={overlayCls} />
        <RD.Content
          aria-describedby={undefined}
          onCloseAutoFocus={returnFocus}
          className="border-border bg-surface text-text fixed top-[15vh] left-1/2 z-50 flex max-h-[70dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 flex-col gap-3 rounded-xl border p-4 shadow-lg"
        >
          <RD.Title className="text-lg font-semibold">
            {t(mode === 'help' ? 'palette.shortcutsTitle' : 'palette.title')}
          </RD.Title>
          {mode === 'help' ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              {KEYS.map(([k, id]) => (
                <div key={id} className="contents">
                  <dt>
                    <kbd className="border-control-border bg-surface-muted rounded border px-1.5 py-0.5 font-mono text-xs">
                      {k.replace('mod', 'Ctrl/⌘')}
                    </kbd>
                  </dt>
                  <dd>{t(`palette.keys.${id}`)}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <>
              <input
                autoFocus
                role="combobox"
                aria-expanded
                aria-controls={listId}
                aria-activedescendant={shown[active] ? `${listId}-${active}` : undefined}
                aria-label={t('palette.search')}
                placeholder={t('palette.placeholder')}
                value={q}
                onChange={(e) => (setQ(e.target.value), setActive(0))}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === 'ArrowDown') move(Math.min(active + 1, shown.length - 1));
                  else if (e.key === 'ArrowUp') move(Math.max(active - 1, 0));
                  else if (e.key === 'Enter' && shown[active]) go(shown[active].to);
                  else return;
                  e.preventDefault();
                }}
                className={clsx(fieldControlClasses(false), controlHeight.lg, 'shrink-0')}
              />
              <ul
                id={listId}
                role="listbox"
                aria-label={t('palette.search')}
                className="overflow-y-auto"
              >
                {shown.map((i, n) => (
                  <li
                    key={i.to}
                    id={`${listId}-${n}`}
                    role="option"
                    aria-selected={n === active}
                    onMouseEnter={() => setActive(n)}
                    onClick={() => go(i.to)}
                    className="aria-selected:bg-surface-muted cursor-pointer rounded-lg px-3 py-2 text-sm"
                  >
                    {i.label}
                    {i.hint && <span className="text-text-secondary ml-2 text-xs">{i.hint}</span>}
                  </li>
                ))}
              </ul>
              {shown.length === 0 && (
                <p className="text-text-secondary text-sm">{t('palette.empty')}</p>
              )}
            </>
          )}
        </RD.Content>
      </RD.Portal>
    </RD.Root>
  );
}
