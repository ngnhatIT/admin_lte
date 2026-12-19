import { useId, useMemo, useState } from 'react';
import * as RD from '@radix-ui/react-dialog';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useHotkey } from '../platform/hotkeys';
import type { NavNode, NavSection } from '../platform/registry';
import { overlayCls } from '../ui/overlay/styles';

const leaves = (n: NavNode): NavNode[] => [...(n.to ? [n] : []), ...n.children.flatMap(leaves)];
const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const KEYS = [
  ['mod+K', 'palette'],
  ['?', 'help'],
  ['/', 'search'],
  ['mod+S', 'save'],
  ['mod+Enter', 'submit'],
  ['Esc', 'close'],
] as const;

/** §2.2.4 (P1): Ctrl/Cmd+K đi tới trang trong menu đã lọc theo quyền; `?` mở bảng phím tắt. */
export function CommandPalette({ navigation }: { navigation: NavSection[] }) {
  const { t } = useTranslation('shell');
  const navigate = useNavigate();
  const [mode, setMode] = useState<'palette' | 'help' | null>(null);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();

  useHotkey('mod+k', () => (setMode('palette'), setQ(''), setActive(0), true));
  useHotkey('?', () => (setMode('help'), true));

  const items = useMemo(
    () =>
      navigation
        .flatMap((s) => s.items.flatMap(leaves))
        .map((n) => ({ to: n.to!, label: t(n.labelKey, { ns: n.namespace }) })),
    [navigation, t],
  );
  const shown = items.filter((i) => norm(i.label).includes(norm(q.trim())));
  const go = (to: string) => {
    setMode(null);
    void navigate(to);
  };

  return (
    <RD.Root open={mode !== null} onOpenChange={(o) => !o && setMode(null)}>
      <RD.Portal>
        <RD.Overlay className={overlayCls} />
        <RD.Content
          aria-describedby={undefined}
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
                  if (e.key === 'ArrowDown') setActive(Math.min(active + 1, shown.length - 1));
                  else if (e.key === 'ArrowUp') setActive(Math.max(active - 1, 0));
                  else if (e.key === 'Enter' && shown[active]) go(shown[active].to);
                  else return;
                  e.preventDefault();
                }}
                className="border-control-border bg-surface min-h-10 rounded-lg border px-3 text-sm"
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
