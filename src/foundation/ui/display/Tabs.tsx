import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import clsx from 'clsx';

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

export interface TabsProps {
  /** Tên của nhóm tab cho screen reader. */
  label: string;
  tabs: readonly TabItem[];
  defaultTab?: string;
}

/**
 * Tab theo mẫu WAI-ARIA (kích hoạt tự động): ←/→ chuyển tab, Home/End về đầu/cuối, Tab vào panel.
 * Chỉ panel đang chọn được render.
 */
export function Tabs({ label, tabs, defaultTab }: TabsProps) {
  const uid = useId();
  const [selected, setSelected] = useState(defaultTab ?? tabs[0]?.id);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = tabs.find((t) => t.id === selected) ?? tabs[0];
  if (!current) return null;
  const index = tabs.indexOf(current);

  const onKeyDown = (e: KeyboardEvent) => {
    const last = tabs.length - 1;
    const next =
      e.key === 'ArrowRight'
        ? index === last
          ? 0
          : index + 1
        : e.key === 'ArrowLeft'
          ? index === 0
            ? last
            : index - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    setSelected(tabs[next]!.id);
    refs.current[next]?.focus();
  };

  return (
    <div className="flex min-w-0 flex-col">
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="border-border flex gap-1 overflow-x-auto border-b px-2"
      >
        {tabs.map((t, i) => {
          const on = t.id === current.id;
          return (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${uid}-tab-${t.id}`}
              aria-selected={on}
              aria-controls={on ? `${uid}-panel-${t.id}` : undefined}
              tabIndex={on ? 0 : -1}
              onClick={() => setSelected(t.id)}
              className={clsx(
                '-mb-px min-h-10 shrink-0 border-b-2 px-3 text-sm whitespace-nowrap',
                on
                  ? 'border-primary text-text font-semibold'
                  : 'text-text-secondary hover:text-text border-transparent',
              )}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`${uid}-panel-${current.id}`}
        aria-labelledby={`${uid}-tab-${current.id}`}
        tabIndex={0}
        className="min-w-0 p-4"
      >
        {current.content}
      </div>
    </div>
  );
}
