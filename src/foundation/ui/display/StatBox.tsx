import clsx from 'clsx';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import { cardCls } from './cardStyles';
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

/** Ô số dashboard (V2-01): nền card, màu solid chỉ ở ô icon; số lớn, nhãn, icon nghĩa trùng nhãn. */
export function StatBox({ tone, value, label, icon: Icon, linkLabel, className }: StatBoxProps) {
  return (
    <div className={clsx(cardCls, 'flex h-full flex-col overflow-hidden', className)}>
      <div className="flex flex-1 items-center gap-4 p-4">
        <span
          className={clsx('grid size-12 shrink-0 place-items-center rounded-xl', solidCls[tone])}
        >
          <Icon aria-hidden className="size-6" />
        </span>
        <div className="min-w-0">
          <p className="text-text text-3xl leading-tight font-semibold tabular-nums">{value}</p>
          <p className="text-text-secondary truncate text-sm">{label}</p>
        </div>
      </div>
      {linkLabel && (
        <p className="border-border text-primary-text flex items-center gap-1 border-t px-4 py-2 text-xs font-medium">
          {linkLabel}
          <ArrowRight aria-hidden className="size-3.5" />
        </p>
      )}
    </div>
  );
}
