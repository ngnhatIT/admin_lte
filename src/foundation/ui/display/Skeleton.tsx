import clsx from 'clsx';

export interface SkeletonProps {
  className?: string;
}

/** Khối giữ chỗ; kích thước qua className. Ẩn khỏi AT (vùng cha nên đặt aria-busy). */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      data-testid="skeleton"
      className={clsx(
        'bg-surface-muted block rounded motion-safe:animate-pulse',
        className ?? 'h-4 w-full',
      )}
    />
  );
}
