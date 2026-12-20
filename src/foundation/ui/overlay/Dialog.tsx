import * as RD from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import clsx from 'clsx';
import type { ReactNode } from 'react';
import { closeBtnCls, overlayCls } from './styles';
import { useReturnFocus } from './useReturnFocus';
import { useGuardedOpen, type GuardedOpenProps } from './useGuardedOpen';

export interface DialogProps extends GuardedOpenProps {
  title: string;
  description?: string;
  /** Phần tử kích hoạt; focus trả về đây khi đóng (UX-01). Không có thì trả về phần tử đang focus trước đó. */
  trigger?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
  /** false: không có nút đóng; dùng cùng `beforeClose={() => false}` cho hộp thoại bắt buộc (vd. reauth). */
  dismissible?: boolean;
  className?: string;
}

export function Dialog({
  title,
  description,
  trigger,
  children,
  footer,
  closeLabel = 'Đóng',
  dismissible = true,
  className,
  ...guard
}: DialogProps) {
  const [open, setOpen] = useGuardedOpen(guard);
  const returnFocus = useReturnFocus(open, !!trigger);
  return (
    <RD.Root open={open} onOpenChange={setOpen}>
      {trigger && <RD.Trigger asChild>{trigger}</RD.Trigger>}
      <RD.Portal>
        <RD.Overlay className={overlayCls} />
        <RD.Content
          aria-modal="true"
          onCloseAutoFocus={returnFocus}
          {...(description ? {} : { 'aria-describedby': undefined })}
          className={clsx(
            'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-xl border border-border bg-surface p-6 text-text shadow-lg',
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4">
            <RD.Title className="text-lg font-semibold">{title}</RD.Title>
            {dismissible && (
              <RD.Close aria-label={closeLabel} className={closeBtnCls}>
                <X aria-hidden className="size-5" />
              </RD.Close>
            )}
          </div>
          {description && (
            <RD.Description className="text-sm text-text-secondary">{description}</RD.Description>
          )}
          {children && <div className="min-h-0 overflow-y-auto">{children}</div>}
          {footer && <div className="flex flex-wrap justify-end gap-2">{footer}</div>}
        </RD.Content>
      </RD.Portal>
    </RD.Root>
  );
}
