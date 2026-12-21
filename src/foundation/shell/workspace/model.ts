// Logic thuần của workspace tabs (spec §2.3, WS-01 … WS-05). URL là nguồn sự thật; ở đây chỉ giữ identity, thứ tự, url gần nhất.
import type { BreadcrumbHandle, FixedTab, RouteHandle } from '../../platform/registry';

export const DEFAULT_MAX_TABS = 12;

export interface Tab {
  identity: string;
  /** pathname + search gần nhất của tab; kích hoạt tab là điều hướng tới url này. */
  url: string;
  title: BreadcrumbHandle;
  /** Resource ID, chỉ để phân biệt tab cùng loại trên giao diện. */
  resourceId?: string;
  fixed?: boolean;
}

export interface WorkspaceState {
  tabs: Tab[];
  /** Tab đang cần chỗ nhưng workspace đã đầy: người dùng phải chọn tab để đóng (WS-04). */
  overflow: Tab | null;
}

interface MatchLike {
  params: Record<string, string | undefined>;
  handle?: unknown;
}

/** Identity của URL hiện tại; null nếu route không phải tab (404, Forbidden, login…). */
export function currentTab(matches: readonly MatchLike[], search: string): Tab | null {
  const m = matches.findLast((x) => (x.handle as Partial<RouteHandle> | undefined)?.tab);
  const handle = m?.handle as RouteHandle | undefined;
  const spec = handle?.tab;
  if (!m || !handle || !spec) return null;
  const query = new URLSearchParams(search);
  const from = spec.duplicateFrom ? query.get(spec.duplicateFrom) : null;
  const id = from ?? (spec.idParam ? m.params[spec.idParam] : undefined);
  const kind = from ? 'duplicate' : spec.kind;
  return {
    identity: [spec.resource, kind, id].filter(Boolean).join(':'),
    url: '',
    title: handle.breadcrumb,
    resourceId: id,
    fixed: spec.fixed,
  };
}

export const initialState = (
  fixed: readonly FixedTab[],
  restored: readonly Tab[] = [],
): WorkspaceState => ({
  tabs: [
    ...fixed.map((f) => ({ identity: f.identity, url: f.to, title: f.breadcrumb, fixed: true })),
    ...restored.filter((r) => !fixed.some((f) => f.identity === r.identity)),
  ],
  overflow: null,
});

/**
 * WS-11: chỉ tham số không nhạy cảm của grid/form mới được lưu lại để khôi phục sau refresh.
 * `q` là chữ người dùng tự gõ (có thể là tên, email) nên không lưu (SEC-01); nó vẫn nằm trên URL của tab đang mở.
 */
const PERSISTABLE = /^(sort|page|size|from|f\..+)$/;

export function persistable(url: string): string {
  const [path = '', search = ''] = url.split('?');
  const keep = new URLSearchParams();
  for (const [k, v] of new URLSearchParams(search)) if (PERSISTABLE.test(k)) keep.append(k, v);
  const q = keep.toString();
  return q ? `${path}?${q}` : path;
}

/** WS-03/WS-04: tab đã có → giữ vị trí, url mới thắng; chưa có → thêm cuối, hoặc báo đầy (không tự evict). */
export function reconcile(
  state: WorkspaceState,
  cur: Tab | null,
  max: number,
  /** Tab vừa bị route hiện tại thay thế (điều hướng replace, vd. tạo xong → chi tiết); bỏ nếu không phải tab cố định. */
  retire?: string,
): WorkspaceState {
  if (retire && retire !== cur?.identity) {
    state = { ...state, tabs: state.tabs.filter((t) => t.fixed || t.identity !== retire) };
  }
  if (!cur) return state.overflow ? { ...state, overflow: null } : state;
  const i = state.tabs.findIndex((t) => t.identity === cur.identity);
  if (i >= 0) {
    const tabs = state.tabs.map((t, k) => (k === i ? { ...t, url: cur.url } : t));
    return { tabs, overflow: null };
  }
  if (state.tabs.filter((t) => !t.fixed).length >= max) return { ...state, overflow: cur };
  return { tabs: [...state.tabs, cur], overflow: null };
}

/** WS-05: đóng tab → tab bên trái; fixed không đóng được. Trả về url cần chuyển tới nếu tab đóng là tab đang active. */
export function close(
  state: WorkspaceState,
  identity: string,
  activeIdentity: string | null,
): { state: WorkspaceState; goto: string | null } {
  const i = state.tabs.findIndex((t) => t.identity === identity);
  const tab = state.tabs[i];
  if (!tab || tab.fixed) return { state, goto: null };
  const tabs = state.tabs.filter((_, k) => k !== i);
  const goto = identity === activeIdentity ? (tabs[i - 1] ?? tabs[0])?.url || '/' : null;
  return { state: { ...state, tabs }, goto };
}
