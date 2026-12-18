import type { ReactNode } from 'react';

export interface EmptyStateProps {
  /** empty: chưa có dữ liệu; no-results: bộ lọc không khớp (UX-04). */
  variant: 'empty' | 'no-results';
  /** Ví dụ "Chưa có người dùng nào." / "Không có kết quả phù hợp với bộ lọc." */
  title: string;
  description?: string;
  action?: ReactNode;
}

/** R-07: không icon/hình minh họa trang trí. */
export function EmptyState({ variant, title, description, action }: EmptyStateProps) {
  return (
    <div data-variant={variant} className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <p className="text-text text-base font-medium">{title}</p>
      {description && <p className="text-text-secondary text-sm">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
