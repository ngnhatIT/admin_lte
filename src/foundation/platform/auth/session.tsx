import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { authHooks } from '../api';
import { notifyReauthenticated, purgeAll, purgeForPermissionChange } from './purge';
import { publish, subscribe } from './sync';
import type { AuthAdapter, Credentials, SessionInfo, SessionStatus } from './types';

interface SessionState {
  status: SessionStatus;
  session: SessionInfo | null;
  /** Lỗi khởi tạo không phải 401 (mạng, 5xx): PC-01 dùng màn lỗi an toàn. */
  bootError: Error | null;
}

export interface SessionApi extends SessionState {
  signIn(c: Credentials): Promise<void>;
  signOut(): Promise<void>;
  reauthenticate(c: Credentials): Promise<void>;
  /** WS-15 / bước 15 dùng: phiên hết hạn hoặc bị thu hồi. */
  markExpired(): void;
  retryBoot(): void;
  /** PC-09: mặc định deny. */
  can(permission: string): boolean;
}

const Ctx = createContext<SessionApi | null>(null);

export function useSession(): SessionApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSession phải nằm trong <SessionProvider>');
  return v;
}

const permKey = (s: SessionInfo | null) => (s ? [...s.permissions].sort().join('|') : '');

export interface SessionProviderProps {
  adapter: AuthAdapter;
  children: ReactNode;
  /** PC-12(c): chu kỳ revalidate quyền. Mặc định 15 phút. */
  revalidateMs?: number;
  /** PC-12(b): window ẩn rồi quay lại sau ngần này thì revalidate. Mặc định 5 phút. */
  staleAfterMs?: number;
}

export function SessionProvider({
  adapter,
  children,
  revalidateMs = 15 * 60_000,
  staleAfterMs = 5 * 60_000,
}: SessionProviderProps) {
  const [state, setState] = useState<SessionState>({
    status: 'initializing',
    session: null,
    bootError: null,
  });
  const [bootTry, setBootTry] = useState(0);

  // PC-02: chưa resolve session thì không có gì protected được render/tải.
  useEffect(() => {
    const ctrl = new AbortController();
    adapter.initialize(ctrl.signal).then(
      (s) => {
        if (ctrl.signal.aborted) return;
        setState({ status: s ? 'authenticated' : 'unauthenticated', session: s, bootError: null });
      },
      (e: unknown) => {
        if (ctrl.signal.aborted) return;
        setState({ status: 'unauthenticated', session: null, bootError: e as Error });
      },
    );
    return () => ctrl.abort();
  }, [adapter, bootTry]);

  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  });

  /** Phiên không còn hợp lệ: khóa UI nhưng giữ draft in-memory để reauth (FM-20, PC-05). */
  const expire = useCallback((broadcast: boolean) => {
    if (latest.current.status !== 'authenticated') return;
    latest.current = { ...latest.current, status: 'expired' };
    setState((s) => (s.status === 'authenticated' ? { ...s, status: 'expired' } : s));
    if (broadcast) publish('expired');
  }, []);

  /** Đóng phiên ở cửa sổ này vì nơi khác đã đăng xuất / đổi người dùng (WS-13, WS-15). */
  const terminate = useCallback(() => {
    purgeAll();
    latest.current = { status: 'terminated', session: null, bootError: null };
    setState(latest.current);
  }, []);

  const inflight = useRef<Promise<void> | null>(null);
  /** PC-12: hỏi lại backend; quyền đổi thì dọn cache/tab bị ảnh hưởng, hết phiên thì khóa. */
  const revalidate = useCallback(
    (broadcast = true) => {
      const cur = latest.current;
      if (cur.status !== 'authenticated' && cur.status !== 'expired') return Promise.resolve();
      inflight.current ??= adapter
        .sessionStatus()
        .then((next) => {
          const prev = latest.current;
          if (!next) return expire(broadcast);
          if (prev.session && next.user.id !== prev.session.user.id) return terminate();
          const changed = permKey(next) !== permKey(prev.session);
          if (!changed && prev.status === 'authenticated') return;
          latest.current = { status: 'authenticated', session: next, bootError: null };
          setState(latest.current);
          if (changed) {
            purgeForPermissionChange();
            if (broadcast) publish('refresh');
          }
        })
        // Lỗi mạng/5xx: giữ nguyên trạng thái; chu kỳ sau thử lại. 401 đã được hook xử lý.
        .catch(() => undefined)
        .finally(() => {
          inflight.current = null;
        });
      return inflight.current;
    },
    [adapter, expire, terminate],
  );

  // WS-15: nhận sự kiện từ window khác.
  useEffect(
    () =>
      subscribe((m) => {
        if (m === 'logout') terminate();
        else if (m === 'expired') expire(false);
        else void revalidate(false);
      }),
    [expire, terminate, revalidate],
  );

  // PC-07 (401 → hết phiên), PC-12(a) (403 trên thao tác từng được phép → kiểm lại quyền).
  useEffect(() => {
    authHooks.onUnauthorized = () => expire(true);
    authHooks.onForbidden = () => void revalidate();
    return () => {
      authHooks.onUnauthorized = undefined;
      authHooks.onForbidden = undefined;
    };
  }, [expire, revalidate]);

  // PC-12(b)(c): quay lại sau ≥ staleAfterMs, và định kỳ.
  useEffect(() => {
    if (state.status !== 'authenticated') return;
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt >= staleAfterMs) void revalidate();
    };
    document.addEventListener('visibilitychange', onVisibility);
    const timer = setInterval(() => void revalidate(), revalidateMs);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(timer);
    };
  }, [state.status, revalidate, revalidateMs, staleAfterMs]);

  const signIn = useCallback(
    async (c: Credentials) => {
      setState((s) => ({ ...s, status: 'authenticating', bootError: null }));
      try {
        const session = await adapter.signIn(c);
        setState({ status: 'authenticated', session, bootError: null });
      } catch (e) {
        setState({ status: 'unauthenticated', session: null, bootError: null });
        throw e;
      }
    },
    [adapter],
  );

  const signOut = useCallback(async () => {
    try {
      await adapter.signOut();
    } finally {
      // Dù backend lỗi vẫn phải dọn state client (PC-07).
      purgeAll();
      latest.current = { status: 'unauthenticated', session: null, bootError: null };
      setState(latest.current);
      publish('logout');
    }
  }, [adapter]);

  const reauthenticate = useCallback(
    async (c: Credentials) => {
      setState((s) => ({ ...s, status: 'reauthenticating' }));
      try {
        const session = await adapter.reauthenticate(c);
        const prev = latest.current.session;
        // Chỉ khôi phục đúng danh tính cũ; người khác đăng nhập vào thì không được thừa hưởng draft (FM-20).
        if (prev && session.user.id !== prev.user.id) {
          terminate();
          publish('logout');
          return;
        }
        latest.current = { status: 'authenticated', session, bootError: null };
        setState(latest.current);
        if (permKey(session) !== permKey(prev)) purgeForPermissionChange();
        publish('refresh');
        notifyReauthenticated();
      } catch (e) {
        setState((s) => ({ ...s, status: 'expired' }));
        throw e;
      }
    },
    [adapter, terminate],
  );

  const markExpired = useCallback(() => expire(true), [expire]);

  const value = useMemo<SessionApi>(() => {
    const perms = new Set(state.session?.permissions ?? []);
    return {
      ...state,
      signIn,
      signOut,
      reauthenticate,
      markExpired,
      retryBoot: () => {
        setState({ status: 'initializing', session: null, bootError: null });
        setBootTry((n) => n + 1);
      },
      can: (p) => perms.has(p),
    };
  }, [state, signIn, signOut, reauthenticate, markExpired]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
