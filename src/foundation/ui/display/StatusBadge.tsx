import clsx from 'clsx';
import type { ReactNode } from 'react';
import { toneBadge, toneIcon, type Tone } from './tones';

export interface StatusBadgeProps {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}

/** DS-09. Luôn có chữ; tone khác neutral có thêm icon nên không chỉ dựa vào màu (DS-02). */
export function StatusBadge({ tone = 'neutral', children, className }: StatusBadgeProps) {
  const Icon = tone === 'neutral' ? null : toneIcon[tone];
  return (
    <span
      data-tone={tone}
      className={clsx(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        toneBadge[tone],
        className,
      )}
    >
      {Icon && <Icon aria-hidden="true" className="size-3.5 shrink-0" />}
      {children}
    </span>
  );
}
