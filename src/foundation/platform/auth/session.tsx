import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { purgeAll } from './purge';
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

export function SessionProvider({
  adapter,
  children,
}: {
  adapter: AuthAdapter;
  children: ReactNode;
}) {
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
      setState({ status: 'unauthenticated', session: null, bootError: null });
    }
  }, [adapter]);

  const reauthenticate = useCallback(
    async (c: Credentials) => {
      setState((s) => ({ ...s, status: 'reauthenticating' }));
      const session = await adapter.reauthenticate(c);
      setState({ status: 'authenticated', session, bootError: null });
    },
    [adapter],
  );

  const markExpired = useCallback(() => {
    setState((s) => (s.status === 'authenticated' ? { ...s, status: 'expired' } : s));
  }, []);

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
