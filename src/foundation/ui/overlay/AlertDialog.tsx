import * as RA from '@radix-ui/react-alert-dialog';
import { useState, type ReactNode } from 'react';
import { btnDanger, btnPrimary, btnSecondary, overlayCls } from './styles';
import { useReturnFocus } from './useReturnFocus';
import { useGuardedOpen, type GuardedOpenProps } from './useGuardedOpen';

export interface AlertDialogProps extends GuardedOpenProps {
  title: string;
  description?: string;
  trigger?: ReactNode;
  cancelLabel?: string;
  /** Động từ + đối tượng, ví dụ "Xóa người dùng" (UX-12). */
  confirmLabel: string;
  tone?: 'default' | 'danger';
  onConfirm: () => void;
  /** Phải nhập đúng chuỗi này mới bật nút xác nhận (UX-03, hành động không thể hoàn tác). */
  confirmText?: string;
  confirmTextLabel?: string;
}

function ConfirmInput({
  expected,
  label,
  onChange,
}: {
  expected: string;
  label: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span>{label}</span>
      <input
        autoComplete="off"
        placeholder={expected}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-10 rounded-lg border border-control-border bg-surface px-3 text-text placeholder:text-placeholder"
      />
    </label>
  );
}

export function AlertDialog({
  title,
  description,
  trigger,
  cancelLabel = 'Hủy',
  confirmLabel,
  tone = 'default',
  onConfirm,
  confirmText,
  confirmTextLabel,
  ...guard
}: AlertDialogProps) {
  const [open, setOpen] = useGuardedOpen(guard);
  const returnFocus = useReturnFocus(open, !!trigger);
  const [typed, setTyped] = useState('');
  const blocked = confirmText !== undefined && typed !== confirmText;
  return (
    <RA.Root
      open={open}
      onOpenChange={(next) => {
        setTyped('');
        setOpen(next);
      }}
    >
      {trigger && <RA.Trigger asChild>{trigger}</RA.Trigger>}
      <RA.Portal>
        <RA.Overlay className={overlayCls} />
        <RA.Content
          aria-modal="true"
          onCloseAutoFocus={returnFocus}
          onKeyDown={(e) => {
            // Ctrl/Cmd+Enter xác nhận như bấm nút (không xác nhận khi còn thiếu chữ cần gõ).
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !blocked) {
              e.preventDefault();
              onConfirm?.();
              setTyped('');
              setOpen(false);
            }
          }}
          className="fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-xl border border-border bg-surface p-6 text-text shadow-lg"
        >
          <RA.Title className="text-lg font-semibold">{title}</RA.Title>
          {description ? (
            <RA.Description className="text-sm text-text-secondary">{description}</RA.Description>
          ) : (
            <RA.Description className="sr-only">{title}</RA.Description>
          )}
          {confirmText !== undefined && (
            <ConfirmInput
              expected={confirmText}
              label={confirmTextLabel ?? `Nhập "${confirmText}" để xác nhận`}
              onChange={setTyped}
            />
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <RA.Cancel className={btnSecondary}>{cancelLabel}</RA.Cancel>
            <RA.Action
              disabled={blocked}
              onClick={onConfirm}
              className={tone === 'danger' ? btnDanger : btnPrimary}
            >
              {confirmLabel}
            </RA.Action>
          </div>
        </RA.Content>
      </RA.Portal>
    </RA.Root>
  );
}
