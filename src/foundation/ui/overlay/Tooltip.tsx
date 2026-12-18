import * as RT from '@radix-ui/react-tooltip';
import { useRef, useState, type ReactElement, type ReactNode } from 'react';

export interface TooltipProps {
  content: ReactNode;
  /** Một phần tử tương tác duy nhất (nhận ref, focus được). */
  children: ReactElement;
  side?: 'top' | 'right' | 'bottom' | 'left';
  /** UX-07: chỉ hiện khi phần tử (hoặc con có `data-truncate`) bị cắt "…". */
  truncatedOnly?: boolean;
  /** Điều khiển từ ngoài (story/test). */
  open?: boolean;
}

function isTruncated(trigger: HTMLElement | null): boolean {
  const el = trigger?.matches('[data-truncate]')
    ? trigger
    : trigger?.querySelector<HTMLElement>('[data-truncate]');
  return !!el && el.scrollWidth > el.clientWidth;
}

export function Tooltip({ content, children, side = 'top', truncatedOnly, open }: TooltipProps) {
  const [shown, setShown] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <RT.Provider delayDuration={300}>
      <RT.Root
        open={open ?? shown}
        onOpenChange={(next) =>
          setShown(next && (!truncatedOnly || isTruncated(triggerRef.current)))
        }
      >
        <RT.Trigger asChild ref={triggerRef}>
          {children}
        </RT.Trigger>
        <RT.Portal>
          <RT.Content
            side={side}
            sideOffset={6}
            className="bg-text text-surface z-[60] max-w-80 rounded-md px-2 py-1 text-xs shadow-md"
          >
            {content}
          </RT.Content>
        </RT.Portal>
      </RT.Root>
    </RT.Provider>
  );
}
