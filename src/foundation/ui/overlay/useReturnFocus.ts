import { useLayoutEffect, useRef } from 'react';

// Safari không focus nút khi click chuột nên `document.activeElement` lúc đó là <body>.
// Nhớ phần tử tương tác gần nhất để vẫn trả focus được về nút đã mở overlay.
let lastPressed: HTMLElement | null = null;
if (typeof document !== 'undefined') {
  document.addEventListener(
    'pointerdown',
    (e) => {
      lastPressed = (e.target as Element).closest<HTMLElement>(
        'button, a[href], [role=button], input, select, textarea',
      );
    },
    true,
  );
}

/** Phần tử đã kích hoạt overlay: đang focus, hoặc (Safari) nút vừa được nhấn. */
export function openerElement(): HTMLElement | null {
  const a = document.activeElement as HTMLElement | null;
  return a && a !== document.body ? a : lastPressed;
}

/**
 * UX-01, AC-16: overlay mở bằng state (không có <Trigger>) phải trả focus về phần tử đã mở nó.
 * Nhớ phần tử lúc mở (trước khi Radix chuyển focus vào trong) và dùng cho `onCloseAutoFocus`.
 */
export function useReturnFocus(open: boolean, hasTrigger: boolean) {
  const opener = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (open && !hasTrigger) opener.current = openerElement();
  }, [open, hasTrigger]);
  return (e: Event) => {
    if (hasTrigger || !opener.current?.isConnected) return;
    e.preventDefault();
    opener.current.focus();
  };
}
