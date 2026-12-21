import * as RadixToast from '@radix-ui/react-toast';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { toneBox, toneIcon } from '../display/tones';

/** UX-09: chỉ success và info; warning/error dùng Alert. */
export type ToastTone = 'success' | 'info';
export interface ToastOptions {
  tone: ToastTone;
  title: string;
  description?: string;
  /** Ghi đè thời gian (ms); mặc định success 4000, info 6000. */
  duration?: number;
}

const DURATION: Record<ToastTone, number> = { success: 4000, info: 6000 };
const MAX_TOASTS = 3;

interface ToastItem extends ToastOptions {
  id: number;
}

const ToastContext = createContext<{ show: (o: ToastOptions) => void } | null>(null);

export function useToast() {
  const ctx = use(ToastContext);
  if (!ctx) throw new Error('useToast phải nằm trong ToastProvider');
  return ctx;
}

export function ToastProvider({
  children,
  closeLabel = 'Đóng',
  regionLabel = 'Thông báo',
}: {
  children: ReactNode;
  closeLabel?: string;
  regionLabel?: string;
}) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const show = useCallback((o: ToastOptions) => {
    setItems((prev) => [{ ...o, id: nextId.current++ }, ...prev].slice(0, MAX_TOASTS));
  }, []);
  const remove = (id: number) => setItems((prev) => prev.filter((t) => t.id !== id));
  const ctx = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext value={ctx}>
      {/* label: tiền tố trình đọc màn hình đọc trước nội dung toast; mặc định của Radix là tiếng Anh */}
      <RadixToast.Provider swipeDirection="right" label={regionLabel}>
        {children}
        {items.map((t) => {
          const Icon = toneIcon[t.tone];
          return (
            <RadixToast.Root
              key={t.id}
              type="background"
              duration={t.duration ?? DURATION[t.tone]}
              onOpenChange={(open) => !open && remove(t.id)}
              data-tone={t.tone}
              className={clsx(
                'flex items-start gap-3 rounded-md border border-l-4 p-3 text-sm shadow-lg',
                toneBox[t.tone],
              )}
            >
              <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <RadixToast.Title className="font-semibold">{t.title}</RadixToast.Title>
                {t.description && (
                  <RadixToast.Description className="mt-1">{t.description}</RadixToast.Description>
                )}
              </div>
              <RadixToast.Close aria-label={closeLabel} className="-m-1 rounded p-1">
                <X aria-hidden="true" className="size-4" />
              </RadixToast.Close>
            </RadixToast.Root>
          );
        })}
        <RadixToast.Viewport
          label={`${regionLabel} ({hotkey})`}
          className="fixed right-4 bottom-4 z-50 m-0 flex w-96 max-w-[calc(100vw-2rem)] list-none flex-col-reverse gap-2 p-0 outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus"
        />
      </RadixToast.Provider>
    </ToastContext>
  );
}
