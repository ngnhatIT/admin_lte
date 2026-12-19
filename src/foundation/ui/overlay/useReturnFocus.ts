import { useLayoutEffect, useRef } from 'react';

/**
 * UX-01, AC-16: overlay mở bằng state (không có <Trigger>) phải trả focus về phần tử đã mở nó.
 * Nhớ phần tử đang focus lúc mở (trước khi Radix chuyển focus vào trong) và dùng cho `onCloseAutoFocus`.
 */
export function useReturnFocus(open: boolean, hasTrigger: boolean) {
  const opener = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (open && !hasTrigger) opener.current = document.activeElement as HTMLElement | null;
  }, [open, hasTrigger]);
  return (e: Event) => {
    if (hasTrigger || !opener.current?.isConnected) return;
    e.preventDefault();
    opener.current.focus();
  };
}
