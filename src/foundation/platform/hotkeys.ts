import { useEffect, useRef, type RefObject } from 'react';

// UX-14, §2.2.4: một listener toàn cục; module đăng ký phím tắt qua đây để phát hiện xung đột.
// Combo: `/`, `mod+s`, `mod+enter` (mod = Ctrl hoặc Cmd). Phím tắt một ký tự không chạy khi focus ở ô nhập.

/** Phím của trình duyệt/hệ điều hành không được ghi đè. */
const RESERVED = new Set([
  'mod+w',
  'mod+t',
  'mod+n',
  'mod+l',
  'mod+r',
  'mod+tab',
  'mod+pageup',
  'mod+pagedown',
  'f5',
]);

export interface Hotkey {
  combo: string;
  /** Chỉ chạy khi focus nằm trong phần tử này (vd. form). Không có = toàn trang. */
  within?: () => Element | null;
  /** Chỉ chạy khi trả true (vd. trang đang hiển thị, không phải tab ẩn). */
  when?: () => boolean;
  /** Trả true nếu đã xử lý (khi đó chặn hành vi mặc định của trình duyệt). */
  run: (e: KeyboardEvent) => boolean | void;
}

const registry = new Set<Hotkey>();

export function registerHotkey(h: Hotkey): () => void {
  if (RESERVED.has(h.combo)) throw new Error(`Phím tắt ${h.combo} trùng phím của trình duyệt`);
  registry.add(h);
  ensureListener();
  return () => registry.delete(h);
}

export function comboOf(e: KeyboardEvent): string {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
  // Shift chỉ tính khi đi cùng Ctrl/Alt hoặc phím không in được; `?` vốn cần Shift.
  const shift = e.shiftKey && (e.key.length > 1 || e.ctrlKey || e.metaKey || e.altKey);
  return `${e.ctrlKey || e.metaKey ? 'mod+' : ''}${e.altKey ? 'alt+' : ''}${shift ? 'shift+' : ''}${key}`;
}

const isTextEntry = (el: Element | null) =>
  !!el &&
  (el.matches(
    'input:not([type=checkbox]):not([type=radio]):not([type=button]), textarea, select',
  ) ||
    (el as HTMLElement).isContentEditable);

/** S2: hộp thoại modal (aria-modal; bảng lệnh không tính, để Ctrl+K đóng được) đang mở thì phím tắt toàn cục không được chạy. */
const modalOpen = () =>
  !!document.querySelector(
    '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]',
  );

function onKeyDown(e: KeyboardEvent) {
  if (e.repeat) return;
  // UX-14, AC-33: không kích hoạt khi IME đang composition (keyCode 229 cho trình duyệt cũ).
  if (e.isComposing || e.keyCode === 229) return;
  const combo = comboOf(e);
  const target = document.activeElement;
  for (const h of registry) {
    if (h.combo !== combo) continue;
    if (!combo.includes('+') && combo.length === 1 && isTextEntry(target)) continue;
    if (!h.within && modalOpen()) continue;
    const scope = h.within?.();
    if (h.within && !(scope && target && scope.contains(target))) continue;
    if (h.when && !h.when()) continue;
    if (h.run(e)) {
      e.preventDefault();
      return;
    }
  }
}

let installed = false;
function ensureListener() {
  if (installed) return;
  installed = true;
  addEventListener('keydown', onKeyDown);
}

/** Đăng ký trong vòng đời component; `run` luôn là bản mới nhất. */
export function useHotkey(
  combo: string,
  run: Hotkey['run'],
  opts: { within?: RefObject<Element | null>; when?: () => boolean } = {},
) {
  const latest = useRef({ run, when: opts.when });
  useEffect(() => {
    latest.current = { run, when: opts.when };
  });
  const { within } = opts;
  useEffect(
    () =>
      registerHotkey({
        combo,
        within: within && (() => within.current),
        when: () => latest.current.when?.() ?? true,
        run: (e) => latest.current.run(e),
      }),
    [combo, within],
  );
}
