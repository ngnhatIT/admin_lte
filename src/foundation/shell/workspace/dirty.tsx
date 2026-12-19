// Dirty/pending registry (WS-08, WS-10, FM-19). Form đăng ký trạng thái vào scope của tab chứa nó; shell đọc để guard.
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

export interface DirtyState {
  /** Có thay đổi chưa lưu. */
  dirty: boolean;
  /** Đang gửi hoặc chưa rõ kết quả: không được đóng (WS-09). */
  pending: boolean;
  /** Lưu và trả true CHỈ khi server xác nhận thành công (FM-19). */
  save?: () => Promise<boolean>;
  /** Bỏ draft, quay về baseline. */
  discard?: () => void;
}

export class DirtyStore {
  private map = new Map<string, DirtyState>();
  private listeners = new Set<() => void>();
  private version = 0;
  get = (id: string) => this.map.get(id);
  set(id: string, s: DirtyState | null) {
    if (s && (s.dirty || s.pending)) this.map.set(id, s);
    else if (!this.map.delete(id)) return;
    this.emit();
  }
  /** Danh sách scope đang dirty hoặc pending. */
  ids = () => [...this.map.keys()];
  private emit() {
    this.version++;
    this.listeners.forEach((l) => l());
  }
  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  snapshot = () => this.version;
}

export interface GuardApi {
  /** Hỏi trước khi rời một form dirty; sạch thì chạy `proceed` ngay (FM-19, UX-02). */
  askLeave(scopeId: string, proceed: (saved?: boolean) => void): void;
}

interface Ctx {
  store: DirtyStore;
  scopeId: string;
  /** Tab chứa trang này đang hiển thị (tab không hiển thị vẫn mounted, WS-10). */
  active: boolean;
  guard: GuardApi;
  /** Đặt/bỏ nhãn tab (vd. tên bản ghi). Chỉ lưu trong bộ nhớ, không vào storage (WS-11). */
  setLabel: (scopeId: string, label: string | null) => void;
}
const WorkspaceCtx = createContext<Ctx | null>(null);

export function WorkspaceProvider({
  store,
  guard,
  setLabel,
  children,
}: {
  store: DirtyStore;
  guard: GuardApi;
  setLabel: Ctx['setLabel'];
  children: ReactNode;
}) {
  return (
    <WorkspaceCtx value={{ store, scopeId: 'page', active: true, guard, setLabel }}>
      {children}
    </WorkspaceCtx>
  );
}

/** Mọi form bên trong thuộc về tab `id`, kể cả khi tab đang ẩn (WS-10). */
export function TabScope({
  id,
  active,
  children,
}: {
  id: string;
  active: boolean;
  children: ReactNode;
}) {
  const parent = use(WorkspaceCtx);
  if (!parent) return children;
  return <WorkspaceCtx value={{ ...parent, scopeId: id, active }}>{children}</WorkspaceCtx>;
}

const NOOP = () => {};

/**
 * Form gọi hook này với trạng thái của nó. Ngoài workspace (story, test) hook không làm gì,
 * và `confirmLeave` chạy thẳng.
 */
export function useDirtyGuard(state: DirtyState) {
  const ctx = use(WorkspaceCtx);
  const ref = useRef(state);
  useEffect(() => {
    ref.current = state;
  });
  const { dirty, pending } = state;
  const store = ctx?.store;
  const scopeId = ctx?.scopeId;
  useEffect(() => {
    if (!store || !scopeId) return;
    store.set(scopeId, {
      dirty,
      pending,
      save: () => ref.current.save?.() ?? Promise.resolve(false),
      discard: () => ref.current.discard?.(),
    });
    return () => store.set(scopeId, null);
  }, [store, scopeId, dirty, pending]);

  const confirmLeave = useCallback(
    (proceed: () => void) => {
      if (!ctx) return proceed();
      ctx.guard.askLeave(ctx.scopeId, proceed);
    },
    [ctx],
  );
  return { confirmLeave };
}

/** Dirty của scope hiện tại (vd. để drawer quyết định có cần hỏi khi đóng). */
export function useScopeDirty(): boolean {
  const ctx = use(WorkspaceCtx);
  useSyncExternalStore(ctx?.store.subscribe ?? (() => NOOP), ctx?.store.snapshot ?? (() => 0));
  return Boolean(ctx && ctx.store.get(ctx.scopeId)?.dirty);
}

export function useDirtySummary(store: DirtyStore) {
  useSyncExternalStore(store.subscribe, store.snapshot);
  return store;
}

/** Chỉ hỏi trước khi rời, không đăng ký trạng thái (cho container như drawer; form bên trong tự đăng ký). */
export function useConfirmLeave() {
  const ctx = use(WorkspaceCtx);
  return useCallback(
    (proceed: () => void) => (ctx ? ctx.guard.askLeave(ctx.scopeId, proceed) : proceed()),
    [ctx],
  );
}

/** Trang đang hiển thị? Tab ẩn vẫn mounted nên dữ liệu có thể cũ: nơi dùng nên tải lại khi quay lại tab. */
export function useTabActive(): boolean {
  return use(WorkspaceCtx)?.active ?? true;
}

/** Trang đặt nhãn cho tab chứa nó (vd. tên bản ghi thay cho mã). Nhãn giữ đến khi tab đóng, kể cả khi trang bị unmount (WS-10). */
export function useTabLabel(label: string | null | undefined) {
  const ctx = use(WorkspaceCtx);
  const setLabel = ctx?.setLabel;
  const scopeId = ctx?.scopeId;
  useEffect(() => {
    if (!setLabel || !scopeId || !label) return;
    setLabel(scopeId, label);
  }, [setLabel, scopeId, label]);
}
