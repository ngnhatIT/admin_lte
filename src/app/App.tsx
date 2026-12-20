import { useMemo } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, matchRoutes, RouterProvider } from 'react-router';
import { useTranslation } from 'react-i18next';
import { cookieAuthAdapter } from '@/adapters/cookie-auth';
import { SessionProvider, useSession, type SessionInfo } from '@/foundation/platform/auth';
import { buildRegistry, QuickActionsProvider } from '@/foundation/platform/registry';
import { AppShell, Forbidden, notFoundRoute } from '@/foundation/shell';
import { currentTab } from '@/foundation/shell/workspace/model';
import { LoginPage, ReauthDialog } from '@/foundation/templates';
import { Button } from '@/foundation/ui/action/Button';
import { Spinner } from '@/foundation/ui/display/Spinner';
import { ErrorState } from '@/foundation/ui/feedback/ErrorState';
import { manifests } from './modules';
import { isMockMode } from './mode';
import { queryClient } from './queryClient';

function Authenticated({ session, onSignOut }: { session: SessionInfo; onSignOut: () => void }) {
  const { t } = useTranslation('auth');
  const permKey = session.permissions.join('|');
  // Router và registry dựng theo quyền của session; đăng xuất thì cả hai bị bỏ (WS-13).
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
  const router = useMemo(
    () =>
      createBrowserRouter([
        {
          // Route lazy tải xong mới render; fallback rỗng giữ hành vi hiện tại và bỏ cảnh báo console của react-router.
          HydrateFallback: () => null,
          element: (
            <AppShell
              navigation={registry.navigation}
              titlePrefix={isMockMode ? '[MOCK] ' : ''}
              showMockBadge={isMockMode}
              user={{ name: session.user.name }}
              onSignOut={onSignOut}
              version={__APP_VERSION__}
              workspace={{ fixedTabs: registry.fixedTabs, scope: session.user.id, resolve }}
            />
          ),
          children: [...registry.routes, notFoundRoute],
        },
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [registry, session.user.id],
  );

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
      <RouterProvider router={router} />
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
    return (
      <main>
        <ErrorState
          title={t('boot.title')}
          description={t('boot.description')}
          actions={<Button onClick={s.retryBoot}>{t('boot.retry')}</Button>}
        />
      </main>
    );
  }
  // FM-20: hết phiên thì GIỮ nguyên app (draft in-memory) và hiện hộp thoại reauth phía trên.
  if (
    (s.status === 'authenticated' || s.status === 'reauthenticating' || s.status === 'expired') &&
    s.session
  ) {
    const locked = s.status !== 'authenticated';
    return (
      <>
        <Authenticated session={s.session} onSignOut={() => void s.signOut()} />
        {locked && (
          <ReauthDialog
            email={s.session.user.email}
            onSubmit={(password) => s.reauthenticate({ email: s.session!.user.email, password })}
            onSignOut={() => void s.signOut()}
          />
        )}
      </>
    );
  }
  return (
    <LoginPage
      onSubmit={s.signIn}
      showMockBadge={isMockMode}
      notice={s.status === 'terminated' ? t('terminated') : undefined}
    />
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
