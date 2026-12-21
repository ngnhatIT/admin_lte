import { createContext, useContext, useMemo, useRef } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, matchRoutes, RouterProvider } from 'react-router';
import { useTranslation } from 'react-i18next';
import { cookieAuthAdapter, requestPasswordReset } from '@/adapters/cookie-auth';
import { setGridStorageScope } from '@/foundation/enterprise/grid/storageScope';
import { isApiError } from '@/foundation/platform/api';
import { SessionProvider, useSession, type SessionInfo } from '@/foundation/platform/auth';
import { useShortcutItems } from '@/foundation/platform/shortcuts';
import { buildRegistry, QuickActionsProvider } from '@/foundation/platform/registry';
import {
  AppShell,
  Forbidden,
  notFoundRoute,
  RouteError,
  type AppShellProps,
} from '@/foundation/shell';
import { useMyAvatar } from '@/modules/account';
import { NotificationBell } from '@/modules/notifications';
import { currentTab } from '@/foundation/shell/workspace/model';
import {
  ForgotPasswordPage,
  LoginPage,
  ReauthDialog,
  StatusPage,
  type LoginPageProps,
} from '@/foundation/templates';
import { Button } from '@/foundation/ui/action/Button';
import { Spinner } from '@/foundation/ui/display/Spinner';
import { ErrorState } from '@/foundation/ui/feedback/ErrorState';
import { ToastProvider } from '@/foundation/ui/feedback/Toast';
import { manifests } from './modules';
import { isMockMode } from './mode';
import { queryClient } from './queryClient';

/** Props của shell đổi theo quyền (menu, tab cố định) nhưng router thì không dựng lại (P0-5). */
const ShellCtx = createContext<AppShellProps | null>(null);

/** Shell kèm phần của module: chuông thông báo, tìm kiếm toàn cục, Yêu thích/Gần đây (bước 36). */
function ShellRoute() {
  const props = useContext(ShellCtx)!;
  const shortcuts = useShortcutItems();
  const avatarUrl = useMyAvatar();
  return (
    <AppShell
      {...props}
      user={props.user && { ...props.user, avatarUrl }}
      headerActions={<NotificationBell />}
      searchTo={(q) => `/search?q=${encodeURIComponent(q)}`}
      shortcuts={shortcuts}
    />
  );
}

function usePermitted(permission?: string) {
  const s = useSession();
  return !permission || !!s.session?.permissions.includes(permission);
}

function Authenticated({ session, onSignOut }: { session: SessionInfo; onSignOut: () => void }) {
  const { t } = useTranslation('auth');
  const { t: tc } = useTranslation('common');
  // Sắp xếp để đổi thứ tự quyền không bị coi là đổi quyền (P0-5).
  setGridStorageScope(session.user.id); // P2: pref/view của grid theo người dùng
  const permKey = [...session.permissions].sort().join('|');
  // Menu, tab cố định và resolve theo quyền hiện tại; đăng xuất thì bị bỏ (WS-13).
  const registry = useMemo(
    () =>
      buildRegistry(
        manifests,
        { can: (p) => session.permissions.includes(p), isFeatureEnabled: () => true },
        { forbidden: Forbidden },
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session.user.id, permKey],
  );
  const perms = useMemo(
    () => new Set(session.permissions),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [permKey],
  );
  const permsRef = useRef(perms);
  // eslint-disable-next-line react-hooks/refs -- handle của route đọc quyền hiện tại, phải đúng ngay trong lần render này
  permsRef.current = perms;
  // AC-11: URL đã lưu chỉ thành tab nếu vẫn khớp một route có khai báo tab (thiếu quyền thì route là Forbidden, không có tab).
  const resolve = useMemo(
    () => (url: string) => {
      const [pathname = '', search = ''] = url.split('?');
      const m = matchRoutes(registry.routes, pathname);
      return m
        ? currentTab(
            m.map((x) => ({ params: x.params, handle: x.route.handle })),
            `?${search}`,
          )
        : null;
    },
    [registry],
  );
  const shellProps = useMemo<AppShellProps>(
    () => ({
      navigation: registry.navigation,
      titlePrefix: isMockMode ? '[MOCK] ' : '',
      showMockBadge: isMockMode,
      user: { name: session.user.name },
      onSignOut,
      version: __APP_VERSION__,
      workspace: { fixedTabs: registry.fixedTabs, scope: session.user.id, resolve },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [registry, resolve, session.user.id],
  );
  // P0-5: router dựng một lần cho mỗi người dùng; quyền kiểm bằng guard trong từng route nên đổi quyền
  // không unmount shell và không mất draft.
  const router = useMemo(() => {
    const all = buildRegistry(
      manifests,
      { can: () => true, isFeatureEnabled: () => true },
      // Ref chỉ được đọc khi guard chạy lúc điều hướng, không phải trong render (P0-5: router không dựng lại khi quyền đổi).
      // eslint-disable-next-line react-hooks/refs
      {
        forbidden: Forbidden,
        guard: { usePermitted, isPermitted: (p) => !p || permsRef.current.has(p) },
      },
    );
    return createBrowserRouter([
      {
        // Route lazy tải xong mới render; fallback rỗng giữ hành vi hiện tại và bỏ cảnh báo console của react-router.
        HydrateFallback: () => null,
        // P0-6: lỗi ở chính shell → trang lỗi toàn màn có mã tham chiếu; lỗi ở route con hiện trong vùng nội dung.
        errorElement: <RouteError fullPage />,
        element: <ShellRoute />,
        // react-router 8.5 không vẽ errorElement của chính route có `lazy` bị lỗi (vùng nội dung trắng), nên
        // route con không khai errorElement; route bọc không path bắt cả lỗi tải chunk lẫn lỗi render.
        children: [
          {
            errorElement: <RouteError />,
            children: [...all.routes, notFoundRoute],
          },
        ],
      },
    ]);
  }, []);

  // PC-15, PC-01: manifest sai → màn lỗi an toàn, không dựng route nào.
  if (registry.errors.length) {
    return (
      <main>
        <ErrorState
          title={t('boot.configTitle')}
          description={t('boot.configDescription')}
          reference={registry.errors[0]?.code}
        />
      </main>
    );
  }
  return (
    <QuickActionsProvider actions={registry.quickActions}>
      <ShellCtx.Provider value={shellProps}>
        {/* UX-06, UX-09: xác nhận ngắn (đã lưu, đã xóa…) hiện bằng toast, một chỗ cho cả app. */}
        <ToastProvider closeLabel={tc('action.close')} regionLabel={tc('toast.region')}>
          <RouterProvider router={router} />
        </ToastProvider>
      </ShellCtx.Provider>
    </QuickActionsProvider>
  );
}

/** Bootstrap theo §6.1: resolve session trước, không render dữ liệu protected khi chưa xong (PC-02). */
function Gate() {
  const { t } = useTranslation('auth');
  const s = useSession();
  if (s.status === 'initializing') {
    return (
      <main className="grid min-h-screen place-items-center">
        <Spinner />
      </main>
    );
  }
  if (s.bootError) {
    // PC-01: màn lỗi an toàn, thử lại được. 503 = bảo trì có chủ đích, còn lại là lỗi hệ thống/mạng.
    const maintenance = isApiError(s.bootError) && s.bootError.status === 503;
    return (
      <StatusPage
        code={maintenance ? '503' : '500'}
        tone={maintenance ? 'warning' : 'danger'}
        title={t(maintenance ? 'maintenance.title' : 'boot.title')}
        description={t(maintenance ? 'maintenance.description' : 'boot.description')}
        reference={isApiError(s.bootError) ? s.bootError.correlationId : undefined}
        referenceLabel={t('login.reference')}
        actions={
          <Button variant="primary" onClick={s.retryBoot}>
            {t('boot.retry')}
          </Button>
        }
      />
    );
  }
  // FM-20: hết phiên thì GIỮ nguyên app (draft in-memory) và hiện hộp thoại reauth phía trên.
  if (
    (s.status === 'authenticated' || s.status === 'reauthenticating' || s.status === 'expired') &&
    s.session
  ) {
    const locked = s.status !== 'authenticated';
    // P2: signOut đã dọn state client trước khi ném lỗi mạng; chỉ cần không để rejection thành unhandled.
    // Phiên phía máy chủ hết hạn theo cookie, nên lỗi này không cần chặn người dùng.
    const signOut = () => void s.signOut().catch(() => undefined);
    return (
      <>
        <Authenticated key={s.session.user.id} session={s.session} onSignOut={signOut} />
        {locked && (
          <ReauthDialog
            email={s.session.user.email}
            onSubmit={(password) => s.reauthenticate({ email: s.session!.user.email, password })}
            onSignOut={signOut}
          />
        )}
      </>
    );
  }
  return (
    <PublicPages
      signIn={s.signIn}
      notice={s.status === 'terminated' ? t('terminated') : undefined}
    />
  );
}

type PublicProps = { signIn: LoginPageProps['onSubmit']; notice?: string };
const PublicCtx = createContext<PublicProps | null>(null);

function LoginRoute() {
  const p = useContext(PublicCtx)!;
  return <LoginPage onSubmit={p.signIn} showMockBadge={isMockMode} notice={p.notice} />;
}

// Chưa đăng nhập: /forgot-password, mọi URL khác là đăng nhập (giữ URL để vào thẳng sau khi đăng nhập).
const publicRoutes = [
  {
    path: '/forgot-password',
    element: <ForgotPasswordPage onSubmit={requestPasswordReset} showMockBadge={isMockMode} />,
  },
  { path: '*', element: <LoginRoute /> },
];

function PublicPages(props: PublicProps) {
  const router = useMemo(() => createBrowserRouter(publicRoutes), []);
  return (
    <PublicCtx.Provider value={props}>
      <RouterProvider router={router} />
    </PublicCtx.Provider>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider adapter={cookieAuthAdapter}>
        <Gate />
      </SessionProvider>
    </QueryClientProvider>
  );
}
