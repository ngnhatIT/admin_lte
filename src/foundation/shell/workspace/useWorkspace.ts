import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useLocation, useMatches, useNavigate, useNavigationType } from 'react-router';
import { onPurge } from '../../platform/auth';
import type { FixedTab } from '../../platform/registry';
import { DirtyStore, type GuardApi } from './dirty';
import {
  close,
  currentTab,
  DEFAULT_MAX_TABS,
  initialState,
  persistable,
  reconcile,
  type Tab,
  type WorkspaceState,
} from './model';

export interface WorkspaceOptions {
  fixedTabs?: readonly FixedTab[];
  /** Số tab tối đa không tính tab cố định (WS-04). */
  maxTabs?: number;
  /** Số tab sạch tối đa được giữ mounted (WS-10). */
  maxMounted?: number;
  /** Phạm vi (user/tenant) của metadata lưu lại để khôi phục sau refresh (WS-11). Không có thì không lưu. */
  scope?: string;
  /** Biến URL đã lưu thành tab nếu URL đó còn route và còn quyền; không thì null (WS-13). */
  resolve?: (url: string) => Tab | null;
}

/** Dấu hiệu "điều hướng do chính trang tab này thực hiện" (vd. grid ghi filter vào URL). */
export const IN_TAB = { inTab: true } as const;

const KEY = 'eaf.workspace';
const SCHEMA = 1;
onPurge(() => sessionStorage.removeItem(KEY));

function restore(scope: string | undefined, resolve: WorkspaceOptions['resolve']): Tab[] {
  if (!scope || !resolve) return [];
  try {
    const raw = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as {
      v?: number;
      scope?: string;
      tabs?: { url?: unknown }[];
    } | null;
    if (raw?.v !== SCHEMA || raw.scope !== scope || !Array.isArray(raw.tabs)) return [];
    return raw.tabs.flatMap((t) => {
      const tab = typeof t.url === 'string' ? resolve(t.url) : null;
      return tab ? [{ ...tab, url: t.url as string }] : [];
    });
  } catch {
    return []; // dữ liệu hỏng: bắt đầu workspace sạch
  }
}

export interface GuardView {
  mode: 'dirty' | 'pending' | 'signout';
  scopeId: string;
  /** Số tab đang dirty/pending (hộp thoại đăng xuất). */
  count?: number;
}
interface GuardRequest extends GuardView {
  /** Chặn do đăng xuất: nội dung 'pending' nói về đăng xuất. */
  signOut?: boolean;
  /** `saved`: đã lưu xong (bất đồng bộ), trạng thái workspace có thể đã đổi (vd. form tự chuyển trang). */
  proceed: (saved?: boolean) => void;
  cancel?: () => void;
}

/** WS-01: không có router thứ hai; chỉ quan sát URL và điều hướng bằng router hiện có. */
export function useWorkspace({
  fixedTabs = [],
  maxTabs = DEFAULT_MAX_TABS,
  maxMounted = 6,
  scope,
  resolve,
}: WorkspaceOptions) {
  const loc = useLocation();
  const matches = useMatches();
  const navigate = useNavigate();
  const navType = useNavigationType();
  const store = useMemo(() => new DirtyStore(), []);
  const [state, setState] = useState<WorkspaceState>(() =>
    initialState(fixedTabs, restore(scope, resolve)),
  );
  const [seen, setSeen] = useState<string | null>(null);
  const [prevActive, setPrevActive] = useState<string | null>(null);
  const [lastTab, setLastTab] = useState<string | null>(null);
  const [guard, setGuard] = useState<GuardRequest | null>(null);
  /** S1: đang chạy "Lưu và đóng"; blocker vẫn ở trạng thái blocked nên không được dựng lại hộp thoại. */
  const [saving, setSaving] = useState(false);
  const [labels, setLabels] = useState<Record<string, string>>({});
  const setLabel = useCallback((id: string, label: string | null) => {
    setLabels((l) => {
      if (label === null) {
        if (!(id in l)) return l;
        const rest = { ...l };
        delete rest[id];
        return rest;
      }
      return l[id] === label ? l : { ...l, [id]: label };
    });
  }, []);

  const href = loc.pathname + loc.search;
  const found = currentTab(matches, loc.search);
  const cur: Tab | null = found && { ...found, url: href };
  const activeIdentity = cur?.identity ?? null;
  if (seen !== href) {
    setSeen(href);
    setPrevActive(activeIdentity);
    // P2: nhớ tab người dùng vừa rời để hủy hộp thoại "workspace đầy" quay đúng về đó.
    if (prevActive && state.tabs.some((t) => t.identity === prevActive)) setLastTab(prevActive);
    const fromTab = (loc.state as { inTab?: boolean } | null)?.inTab === true;
    // Điều hướng replace sang identity khác (tạo xong → chi tiết) thay thế tab cũ, trừ khi nó còn dirty.
    const retire =
      navType === 'REPLACE' && !fromTab && prevActive && !store.get(prevActive)
        ? prevActive
        : undefined;
    setState((s) => reconcile(s, cur, maxTabs, retire));
  }

  // WS-13: registry đổi (quyền đổi) → bỏ tab không còn khớp route có quyền; draft của chúng bị bỏ theo.
  const [seenResolve, setSeenResolve] = useState({ fn: resolve });
  if (seenResolve.fn !== resolve) {
    setSeenResolve({ fn: resolve });
    if (resolve) {
      const keep = (t: Tab) => t.fixed || resolve(t.url) !== null;
      setState((s) => ({ ...s, tabs: s.tabs.filter(keep) }));
    }
  }

  // WS-11/AC-11: lưu metadata tối thiểu (identity + URL đã lọc tham số), không lưu draft.
  useEffect(() => {
    if (!scope) return;
    const tabs = state.tabs
      .filter((t) => !t.fixed)
      .map((t) => ({ identity: t.identity, url: persistable(t.url) }));
    sessionStorage.setItem(KEY, JSON.stringify({ v: SCHEMA, scope, tabs }));
  }, [scope, state.tabs]);

  // WS-12: cảnh báo best-effort khi refresh/đóng trình duyệt lúc còn draft hoặc mutation đang chạy.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (store.ids().length) e.preventDefault();
    };
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [store]);

  // WS-06: Back/Forward rời form dirty đi qua guard. Chuyển tab (điều hướng push) giữ nguyên draft nên không chặn.
  const blocker = useBlocker(
    ({ historyAction }) =>
      historyAction === 'POP' && activeIdentity !== null && !!store.get(activeIdentity),
  );
  // Lần chặn đã xử lý xong: router bỏ chặn chậm hơn một nhịp render so với setSaving(false), không hỏi lại lần đó.
  const [handled, setHandled] = useState<unknown>(null);
  if (
    blocker.state === 'blocked' &&
    blocker.location !== handled &&
    !guard &&
    !saving &&
    activeIdentity
  ) {
    const entry = store.get(activeIdentity);
    const loc = blocker.location;
    setGuard({
      mode: entry?.pending ? 'pending' : 'dirty',
      scopeId: activeIdentity,
      // Đã lưu thì form tự chuyển trang rồi: thực hiện tiếp lệnh Back cũ sẽ bị chặn lần nữa (hộp thoại "Chưa thể đóng" thừa).
      proceed: (saved) => {
        setHandled(loc);
        if (saved) blocker.reset();
        else blocker.proceed();
      },
      cancel: () => {
        setHandled(loc);
        blocker.reset();
      },
    });
  }

  const askLeave = (scopeId: string, proceed: (saved?: boolean) => void) => {
    const entry = store.get(scopeId);
    if (!entry) return proceed();
    setGuard({ mode: entry.pending ? 'pending' : 'dirty', scopeId, proceed });
  };

  /** S4 (WS-05, WS-09): đăng xuất không âm thầm bỏ draft; có thao tác chưa rõ kết quả thì chặn. */
  const askSignOut = (proceed: () => void) => {
    const ids = store.ids();
    const pending = ids.find((id) => store.get(id)?.pending);
    if (pending) return setGuard({ mode: 'pending', scopeId: pending, proceed, signOut: true });
    if (ids.length) setGuard({ mode: 'signout', scopeId: ids[0]!, count: ids.length, proceed });
    else proceed();
  };

  // `proceed` có thể chạy sau khi lưu xong (bất đồng bộ): phải đọc state/active MỚI, không dùng closure cũ.
  const latest = useRef({ state, activeIdentity });
  useEffect(() => {
    latest.current = { state, activeIdentity };
  });
  const doClose = (identity: string) => {
    const r = close(latest.current.state, identity, latest.current.activeIdentity);
    setState(r.state);
    if (r.goto) void navigate(r.goto);
  };

  return {
    store,
    // Chỉ nhãn của tab còn mở; nhãn của tab đã đóng bị bỏ để không rò bộ nhớ.
    labels: Object.fromEntries(
      state.tabs.flatMap((t) => (t.identity in labels ? [[t.identity, labels[t.identity]!]] : [])),
    ),
    setLabel,
    tabs: state.tabs,
    activeIdentity,
    overflow: state.overflow,
    maxTabs,
    maxMounted,
    askSignOut,
    guardApi: { askLeave } as GuardApi,
    guard: guard && {
      mode: guard.mode,
      scopeId: guard.scopeId,
      count: guard.count,
      signOut: guard.signOut,
      title: state.tabs.find((t) => t.identity === guard.scopeId)?.title ?? null,
      resourceId: state.tabs.find((t) => t.identity === guard.scopeId)?.resourceId,
    },
    /** Ở lại và tiếp tục chỉnh sửa. */
    guardContinue() {
      guard?.cancel?.();
      setGuard(null);
    },
    /** Bỏ thay đổi rồi thực hiện điều đã định. */
    guardDiscard() {
      if (!guard) return;
      if (guard.mode !== 'signout') store.get(guard.scopeId)?.discard?.();
      const go = guard.proceed;
      setGuard(null);
      go();
    },
    /** FM-19: chỉ tiếp tục sau khi lưu được xác nhận; thất bại thì đưa người dùng tới tab để xem lỗi. */
    async guardSave() {
      if (!guard) return;
      const { scopeId, proceed, cancel } = guard;
      setGuard(null);
      setSaving(true);
      let ok: boolean;
      try {
        ok = (await store.get(scopeId)?.save?.()) ?? false;
      } finally {
        setSaving(false);
      }
      if (ok) return proceed(true);
      cancel?.();
      const tab = state.tabs.find((t) => t.identity === scopeId);
      if (tab) void navigate(tab.url);
    },
    /** WS-05: mọi thao tác đóng đi qua dirty guard. */
    closeTab(identity: string) {
      askLeave(identity, (saved) =>
        // Sau khi lưu, form thường tự chuyển sang trang khác và thay thế tab: chỉ bỏ tab, không đoán trang đích.
        saved ? setState((s) => close(s, identity, null).state) : doClose(identity),
      );
    },
    /** Workspace đầy: đóng một tab để nhường chỗ (đích đang mở), hoặc huỷ và quay về tab gần nhất. */
    resolveOverflow(closeIdentity: string | null) {
      if (!state.overflow) return;
      if (closeIdentity) {
        askLeave(closeIdentity, () =>
          setState((s) =>
            reconcile(close(s, closeIdentity, null).state, s.overflow ?? state.overflow!, maxTabs),
          ),
        );
      } else {
        setState({ ...state, overflow: null });
        void navigate(
          (state.tabs.find((t) => t.identity === lastTab) ?? state.tabs.at(-1))?.url ?? '/',
        );
      }
    },
  };
}
