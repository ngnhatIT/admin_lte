import * as RD from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import clsx from 'clsx';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { closeBtnCls, overlayCls } from './styles';
import { useGuardedOpen, type GuardedOpenProps } from './useGuardedOpen';

const NestedCtx = createContext(false);

// Desktop 400/560/720 (UX-01); tablet cùng bề rộng dạng overlay; mobile fullscreen.
const sizeCls = { sm: 'md:w-[400px]', md: 'md:w-[560px]', lg: 'md:w-[720px]' } as const;

export interface DrawerProps extends GuardedOpenProps {
  title: string;
  description?: string;
  size?: keyof typeof sizeCls;
  /** false: non-modal, không overlay, không trap focus (UX-02). */
  modal?: boolean;
  trigger?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
  /** UX-01: trả focus về đúng điểm kích hoạt khi đóng (cần khi mở bằng code, không qua `trigger`). */
  returnFocusTo?: () => HTMLElement | null;
}

export function Drawer({
  title,
  description,
  size = 'md',
  modal = true,
  trigger,
  children,
  footer,
  closeLabel = 'Đóng',
  returnFocusTo,
  ...guard
}: DrawerProps) {
  const [open, setOpen] = useGuardedOpen(guard);
  const nested = useContext(NestedCtx);
  useEffect(() => {
    if (open && nested && import.meta.env.DEV) {
      console.error('[Drawer] Không lồng drawer (UX-01).');
    }
  }, [open, nested]);
  return (
    <RD.Root open={open} onOpenChange={setOpen} modal={modal}>
      {trigger && <RD.Trigger asChild>{trigger}</RD.Trigger>}
      <RD.Portal>
        {modal && <RD.Overlay className={overlayCls} />}
        <RD.Content
          // Non-modal (UX-02) không trap focus nên không được khai aria-modal.
          aria-modal={modal || undefined}
          onCloseAutoFocus={(e) => {
            const el = returnFocusTo?.();
            if (el) {
              e.preventDefault();
              el.focus();
            }
          }}
          {...(description ? {} : { 'aria-describedby': undefined })}
          className={clsx(
            'fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border bg-surface text-text shadow-lg md:max-w-full',
            sizeCls[size],
          )}
        >
          <NestedCtx.Provider value>
            <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
              <div className="flex flex-col gap-1">
                <RD.Title className="text-lg font-semibold">{title}</RD.Title>
                {description && (
                  <RD.Description className="text-sm text-text-secondary">
                    {description}
                  </RD.Description>
                )}
              </div>
              <RD.Close aria-label={closeLabel} className={closeBtnCls}>
                <X aria-hidden className="size-5" />
              </RD.Close>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">{children}</div>
            {footer && (
              <div className="flex flex-wrap justify-end gap-2 border-t border-border px-6 py-4">
                {footer}
              </div>
            )}
          </NestedCtx.Provider>
        </RD.Content>
      </RD.Portal>
    </RD.Root>
  );
}
