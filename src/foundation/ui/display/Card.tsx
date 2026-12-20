import { useId, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { ChevronUp, Maximize2, type LucideIcon } from 'lucide-react';
import { IconButton } from '../action/IconButton';
import { Dialog } from '../overlay/Dialog';

export interface CardProps {
  title: string;
  icon?: LucideIcon;
  /** Control phụ ở header (bên trái nút thu gọn/phóng to). */
  tools?: ReactNode;
  footer?: ReactNode;
  collapsible?: boolean;
  maximizable?: boolean;
  collapseLabel?: string;
  expandLabel?: string;
  maximizeLabel?: string;
  className?: string;
  children: ReactNode;
}

/** V2-02: khối nội dung có tiêu đề; không có nút "gỡ khối" vì không mang nghĩa nghiệp vụ (UX-17). */
export function Card({
  title,
  icon: Icon,
  tools,
  footer,
  collapsible,
  maximizable,
  collapseLabel = 'Thu gọn',
  expandLabel = 'Mở rộng',
  maximizeLabel = 'Phóng to',
  className,
  children,
}: CardProps) {
  const id = useId();
  const [open, setOpen] = useState(true);
  const [max, setMax] = useState(false);
  return (
    <section
      aria-labelledby={`${id}-t`}
      className={clsx(
        'border-border bg-surface text-text flex min-w-0 flex-col rounded-lg border shadow-card',
        className,
      )}
    >
      <header className="border-border flex min-h-12 items-center gap-2 border-b px-4 py-2">
        {Icon && <Icon aria-hidden className="text-text-secondary size-4 shrink-0" />}
        <h2 id={`${id}-t`} className="min-w-0 flex-1 truncate text-base font-semibold">
          {title}
        </h2>
        {tools}
        {maximizable && (
          <Dialog
            title={title}
            open={max}
            onOpenChange={setMax}
            className="h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)]!"
            trigger={
              <IconButton
                size="sm"
                label={maximizeLabel}
                icon={<Maximize2 aria-hidden className="size-4" />}
              />
            }
          >
            {children}
          </Dialog>
        )}
        {collapsible && (
          <IconButton
            size="sm"
            label={open ? collapseLabel : expandLabel}
            aria-expanded={open}
            aria-controls={`${id}-b`}
            icon={<ChevronUp aria-hidden className={clsx('size-4', !open && 'rotate-180')} />}
            onClick={() => setOpen(!open)}
          />
        )}
      </header>
      <div id={`${id}-b`} hidden={!open} className="min-h-0 flex-1 p-4">
        {children}
      </div>
      {footer && open && <footer className="border-border border-t px-4 py-3">{footer}</footer>}
    </section>
  );
}
