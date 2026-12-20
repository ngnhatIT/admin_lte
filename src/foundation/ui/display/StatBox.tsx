import clsx from 'clsx';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import { solidCls, type StatBoxTone } from './solidTones';

export interface StatBoxProps {
  tone: StatBoxTone;
  value: string;
  label: string;
  icon: LucideIcon;
  /** Dòng cuối "Xem thêm"; hộp không tự là link (ui không phụ thuộc router), nơi dùng bọc bằng Link. */
  linkLabel?: string;
  className?: string;
}

/** Ô số màu kiểu dashboard (V2-01): số lớn, nhãn, icon nghĩa trùng nhãn. */
export function StatBox({ tone, value, label, icon: Icon, linkLabel, className }: StatBoxProps) {
  return (
    <div
      className={clsx(
        'relative flex h-full flex-col overflow-hidden rounded-lg shadow-card',
        solidCls[tone],
        className,
      )}
    >
      <div className="flex flex-1 items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="text-3xl font-bold tabular-nums">{value}</p>
          <p className="mt-1 truncate text-sm">{label}</p>
        </div>
        <Icon aria-hidden className="size-12 shrink-0 opacity-40" />
      </div>
      {linkLabel && (
        <p className="flex items-center justify-center gap-1 bg-scrim/20 py-1.5 text-xs font-medium">
          {linkLabel}
          <ArrowRight aria-hidden className="size-3.5" />
        </p>
      )}
    </div>
  );
}
