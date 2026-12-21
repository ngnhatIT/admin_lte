// Yêu thích / Gần đây (design §5.5). Chỉ lưu loại + ID theo user (WS-11/SEC-01): không lưu tên;
// nhãn tra lúc hiển thị qua /lookup, bản ghi đã xóa hoặc mất quyền thì ẩn và dọn khỏi danh sách.
import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { useSession } from './auth';

// Tên loại trùng đoạn đầu của route chi tiết (`/<type>/:id`) và tiền tố quyền đọc (`<type>.read`).
export const SHORTCUT_TYPES = ['users', 'products', 'roles', 'purchase-orders'] as const;
export type ShortcutType = (typeof SHORTCUT_TYPES)[number];
export interface ShortcutRef {
  type: ShortcutType;
  id: string;
}
export interface ShortcutItem extends ShortcutRef {
  label: string;
  to: string;
}
export const MAX_SHORTCUTS = 10;
const VERSION = 1;

export const shortcutPath = (r: ShortcutRef) => `/${r.type}/${encodeURIComponent(r.id)}`;
const keyOf = (r: ShortcutRef) => `${r.type}:${r.id}`;
const same = (a: ShortcutRef) => (b: ShortcutRef) => a.type === b.type && a.id === b.id;

interface State {
  favorites: ShortcutRef[];
  recent: ShortcutRef[];
}
const EMPTY: State = { favorites: [], recent: [] };
const storageKey = (userId: string) => `eaf.shortcuts.${userId}`;

const valid = (x: unknown): x is ShortcutRef =>
  !!x &&
  typeof x === 'object' &&
  SHORTCUT_TYPES.includes((x as ShortcutRef).type) &&
  typeof (x as ShortcutRef).id === 'string' &&
  (x as ShortcutRef).id.length > 0 &&
  // shortcut: id chứa dấu phẩy không tra được qua /lookup?refs=…; ID hiện tại không có dấu phẩy.
  !(x as ShortcutRef).id.includes(',');

/** Dữ liệu hỏng hoặc sai version → danh sách rỗng; chỉ giữ đúng {type, id}. */
export function parseShortcuts(raw: string | null): State {
  try {
    const v: unknown = JSON.parse(raw ?? 'null');
    if (!v || typeof v !== 'object' || (v as { v?: unknown }).v !== VERSION) return EMPTY;
    const pick = (a: unknown) =>
      Array.isArray(a)
        ? a
            .filter(valid)
            .slice(0, MAX_SHORTCUTS)
            .map((r) => ({ type: r.type, id: r.id }))
        : [];
    const s = v as Record<string, unknown>;
    return { favorites: pick(s.favorites), recent: pick(s.recent) };
  } catch {
    return EMPTY; // JSON hỏng: bắt đầu lại từ rỗng
  }
}

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; state: State }>();

function read(userId: string): State {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(storageKey(userId));
  } catch {
    return cache.get(userId)?.state ?? EMPTY; // storage bị chặn: chỉ có hiệu lực trong phiên
  }
  const hit = cache.get(userId);
  if (hit && hit.raw === raw) return hit.state;
  const state = parseShortcuts(raw);
  cache.set(userId, { raw, state });
  return state;
}

function write(userId: string, next: State) {
  const raw = JSON.stringify({ v: VERSION, ...next });
  try {
    localStorage.setItem(storageKey(userId), raw);
  } catch {
    // storage bị chặn: vẫn giữ trong bộ nhớ cho phiên này
  }
  cache.set(userId, { raw, state: next });
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  // Cửa sổ khác đổi danh sách: localStorage phát `storage`.
  const onStorage = (e: StorageEvent) => e.key?.startsWith('eaf.shortcuts.') && l();
  addEventListener('storage', onStorage);
  return () => {
    listeners.delete(l);
    removeEventListener('storage', onStorage);
  };
}

/** Thêm lên đầu, bỏ trùng, cắt còn 10. */
export const pushFront = (list: ShortcutRef[], r: ShortcutRef) =>
  [r, ...list.filter((x) => !same(r)(x))].slice(0, MAX_SHORTCUTS);

export function useShortcuts() {
  const userId = useSession().session?.user.id ?? null;
  const state = useSyncExternalStore(subscribe, () => (userId ? read(userId) : EMPTY));
  const update = useCallback(
    (f: (s: State) => State) => userId && write(userId, f(read(userId))),
    [userId],
  );
  return {
    ...state,
    isFavorite: (r: ShortcutRef) => state.favorites.some(same(r)),
    toggleFavorite: (r: ShortcutRef) =>
      update((s) => ({
        ...s,
        favorites: s.favorites.some(same(r))
          ? s.favorites.filter((x) => !same(r)(x))
          : pushFront(s.favorites, r),
      })),
    visit: useCallback(
      (r: ShortcutRef) => update((s) => ({ ...s, recent: pushFront(s.recent, r) })),
      [update],
    ),
    /** Bỏ các mục không còn tồn tại hoặc không còn quyền (theo kết quả /lookup). */
    keepOnly: useCallback(
      (alive: Set<string>) =>
        update((s) => ({
          favorites: s.favorites.filter((r) => alive.has(keyOf(r))),
          recent: s.recent.filter((r) => alive.has(keyOf(r))),
        })),
      [update],
    ),
  };
}

/** Ghi "Gần đây" khi mở trang chi tiết một bản ghi. */
export function useRecordVisit(r: ShortcutRef | undefined) {
  const { visit } = useShortcuts();
  const type = r?.type;
  const id = r?.id;
  useEffect(() => {
    if (type && id) visit({ type, id });
  }, [type, id, visit]);
}

/** Yêu thích và Gần đây kèm nhãn; mục không tra được thì ẩn và dọn khỏi storage. */
export function useShortcutItems(): { favorites: ShortcutItem[]; recent: ShortcutItem[] } {
  const s = useShortcuts();
  const refs = useMemo(
    () => [...new Set([...s.favorites, ...s.recent].map(keyOf))].sort(),
    [s.favorites, s.recent],
  );
  const q = useQuery({
    queryKey: ['lookup', refs],
    queryFn: ({ signal }) =>
      api.get<{ items: { ref: string; label: string }[] }>('/lookup', {
        query: { refs: refs.join(',') },
        signal,
      }),
    enabled: refs.length > 0,
    staleTime: 60_000,
  });
  const labels = useMemo(() => new Map(q.data?.items.map((i) => [i.ref, i.label]) ?? []), [q.data]);
  const { keepOnly } = s;
  useEffect(() => {
    // Chỉ dọn khi tra thành công cho đúng bộ refs hiện tại; lỗi mạng không được xóa danh sách.
    if (q.isSuccess && refs.some((r) => !labels.has(r))) keepOnly(new Set(labels.keys()));
  }, [q.isSuccess, refs, labels, keepOnly]);
  const toItems = (list: ShortcutRef[]) =>
    list.flatMap((r) => {
      const label = labels.get(keyOf(r));
      return label ? [{ ...r, label, to: shortcutPath(r) }] : [];
    });
  return { favorites: toItems(s.favorites), recent: toItems(s.recent) };
}
