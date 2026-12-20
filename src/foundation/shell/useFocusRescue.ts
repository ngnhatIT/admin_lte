import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * A1 (WCAG 2.4.3): phần tử đang focus bị gỡ khỏi DOM (nút đổi trạng thái, thanh bulk, dòng bị xóa...)
 * thì focus rơi về <body>. Chuyển focus về vùng nội dung để bàn phím và screen reader không mất vị trí.
 * Trường hợp có đích tốt hơn (tab kế, dòng kế) tự xử lý riêng; hook này chỉ là lưới an toàn.
 */
export function useFocusRescue(target: () => HTMLElement | null) {
  useEffect(() => {
    let last: Element | null = null;
    const onIn = (e: FocusEvent) => (last = e.target as Element);
    document.addEventListener('focusin', onIn);
    const mo = new MutationObserver(() => {
      if (!last || last.isConnected) return;
      const gone = last;
      // Đợi một khung hình để Radix/useReturnFocus kịp trả focus.
      requestAnimationFrame(() => {
        if (last !== gone || document.activeElement !== document.body) return;
        last = null;
        target()?.focus({ preventScroll: true });
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      document.removeEventListener('focusin', onIn);
      mo.disconnect();
    };
  }, [target]);
}

/** Đổi trang (pathname) thì chuyển focus vào vùng nội dung; không làm gì ở lần render đầu. */
export function useRouteFocus(target: () => HTMLElement | null) {
  const { pathname } = useLocation();
  const prev = useRef<string | null>(null);
  useEffect(() => {
    if (prev.current !== null && prev.current !== pathname) {
      const a = document.activeElement;
      // Trang mới đã tự focus một ô nhập (autoFocus) thì giữ nguyên.
      const typing = a instanceof HTMLElement && a.matches('input, textarea, select');
      if (!typing) target()?.focus({ preventScroll: true });
    }
    prev.current = pathname;
  }, [pathname, target]);
}

/** S6: mỗi tab nhớ vị trí cuộn của vùng nội dung; tab mới bắt đầu từ đầu trang. */
export function useTabScroll(target: () => HTMLElement | null, identity: string | null) {
  const saved = useRef(new Map<string, number>());
  const current = useRef<string | null>(null);
  useEffect(() => {
    const el = target();
    if (!el) return;
    const onScroll = () => {
      if (current.current) saved.current.set(current.current, el.scrollTop);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [target]);
  useLayoutEffect(() => {
    current.current = identity;
    const el = target();
    if (el) el.scrollTop = (identity && saved.current.get(identity)) || 0;
  }, [identity, target]);
}
