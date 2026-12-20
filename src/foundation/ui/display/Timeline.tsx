import type { ReactNode } from 'react';
import clsx from 'clsx';
import type { LucideIcon } from 'lucide-react';
import { solidCls, type StatBoxTone } from './solidTones';

export interface TimelineItem {
  id: string;
  /** Nhãn nhóm đã định dạng sẵn (thường là ngày); ui không tự định dạng theo locale. */
  group: string;
  time: string;
  icon: LucideIcon;
  tone: StatBoxTone;
  content: ReactNode;
}

/** Dòng thời gian nhóm theo ngày, giữ thứ tự đầu vào. */
export function Timeline({ items }: { items: readonly TimelineItem[] }) {
  const groups = new Map<string, TimelineItem[]>();
  for (const it of items) groups.set(it.group, [...(groups.get(it.group) ?? []), it]);
  return (
    <div className="flex flex-col gap-3">
      {[...groups].map(([group, list]) => (
        <div key={group}>
          <p className="text-text-secondary mb-2 text-xs font-semibold">{group}</p>
          <ol className="border-border ml-3.5 flex flex-col gap-3 border-l pl-6">
            {list.map(({ id, time, icon: Icon, tone, content }) => (
              <li key={id} className="relative">
                <span
                  aria-hidden
                  className={clsx(
                    'absolute top-0 -left-[2.375rem] grid size-7 place-items-center rounded-full',
                    solidCls[tone],
                  )}
                >
                  <Icon className="size-3.5" />
                </span>
                <p className="text-text-secondary text-xs tabular-nums">{time}</p>
                <div className="text-sm">{content}</div>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}
