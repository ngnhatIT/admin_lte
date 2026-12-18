import clsx from 'clsx';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { toneBox, toneIcon, type StatusTone } from '../display/tones';

export interface AlertProps {
  tone: StatusTone;
  title?: string;
  children?: ReactNode;
  actions?: ReactNode;
  onClose?: () => void;
  /** Bắt buộc khi có onClose. */
  closeLabel?: string;
  /** Mặc định: danger/warning = alert, còn lại = status (UX-09). */
  role?: 'alert' | 'status';
  className?: string;
}

/** DS-13: luôn icon + viền status + vạch trái 4px. */
export function Alert({
  tone,
  title,
  children,
  actions,
  onClose,
  closeLabel,
  role,
  className,
}: AlertProps) {
  const Icon = toneIcon[tone];
  return (
    <div
      role={role ?? (tone === 'danger' || tone === 'warning' ? 'alert' : 'status')}
      data-tone={tone}
      className={clsx(
        'flex items-start gap-3 rounded-md border border-l-4 p-3 text-sm',
        toneBox[tone],
        className,
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-1' : undefined}>{children}</div>}
        {actions && <div className="mt-2 flex flex-wrap gap-2">{actions}</div>}
      </div>
      {onClose && (
        <button
          type="button"
          aria-label={closeLabel}
          onClick={onClose}
          className="-m-1 rounded p-1 hover:bg-surface/40"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      )}
    </div>
  );
}
