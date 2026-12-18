import { useCallback, useState } from 'react';

export interface GuardedOpenProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Trả false để chặn đóng (Escape, click ngoài, nút đóng). Dùng cho dirty guard (FM-19, UX-02). */
  beforeClose?: () => boolean;
}

export function useGuardedOpen({
  open,
  defaultOpen = false,
  onOpenChange,
  beforeClose,
}: GuardedOpenProps) {
  const [inner, setInner] = useState(defaultOpen);
  const current = open ?? inner;
  const setOpen = useCallback(
    (next: boolean) => {
      if (!next && beforeClose && !beforeClose()) return;
      if (open === undefined) setInner(next);
      onOpenChange?.(next);
    },
    [open, onOpenChange, beforeClose],
  );
  return [current, setOpen] as const;
}
