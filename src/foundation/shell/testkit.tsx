// Dữ liệu và tiện ích dùng chung cho story/test của shell. Không dùng trong app.
import { useState, type ReactNode } from 'react';
import { LayoutDashboard, Users } from 'lucide-react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { addModuleResources, i18n, initI18n } from '../platform/i18n';
import { buildRegistry, type ModuleManifest, type RouteHandle } from '../platform/registry';
import { AppShell, type AppShellProps } from './AppShell';
import { shellLocales } from './locales';
import { notFoundRoute } from './NotFound';

const page = (text: string) => () => Promise.resolve({ default: () => <p>{text}</p> });

export const demoLocales = {
  vi: {
    overview: 'Tổng quan',
    users: 'Người dùng',
    orders: 'Đơn đặt hàng nhà cung cấp theo từng kỳ thanh toán',
    settings: 'Cài đặt',
    general: 'Chung',
    security: 'Bảo mật',
    audit: 'Nhật ký kiểm tra',
  },
  ja: {
    overview: '概要',
    users: 'ユーザー',
    orders: '支払サイクルごとのサプライヤー発注書',
    settings: '設定',
    general: '一般',
    security: 'セキュリティ',
    audit: '監査ログ',
  },
  en: {
    overview: 'Overview',
    users: 'Users',
    orders: 'Supplier purchase orders by payment cycle',
    settings: 'Settings',
    general: 'General',
    security: 'Security',
    audit: 'Audit log',
  },
};

const base = { version: '1.0.0', namespace: 'demo', permissions: [] };

export const demoManifests: ModuleManifest[] = [
  {
    ...base,
    id: 'overview',
    labelKey: 'overview',
    routes: [{ path: '/', lazy: page('Trang tổng quan') }],
    navigation: [
      { id: 'overview', labelKey: 'overview', to: '/', icon: LayoutDashboard, group: 'workspace' },
    ],
  },
  {
    ...base,
    id: 'users',
    labelKey: 'users',
    routes: [{ path: '/users', lazy: page('Trang người dùng') }],
    navigation: [{ id: 'users', labelKey: 'users', to: '/users', icon: Users, group: 'business' }],
  },
  {
    ...base,
    id: 'orders',
    labelKey: 'orders',
    routes: [{ path: '/orders', lazy: page('Trang đơn hàng') }],
    navigation: [{ id: 'orders', labelKey: 'orders', to: '/orders', group: 'business' }],
  },
  {
    ...base,
    id: 'settings',
    labelKey: 'settings',
    routes: [
      { path: '/settings', lazy: page('Cài đặt chung'), breadcrumbKey: 'general' },
      { path: '/settings/audit', lazy: page('Nhật ký'), breadcrumbKey: 'audit' },
    ],
    navigation: [
      {
        id: 'settings',
        labelKey: 'settings',
        group: 'administration',
        children: [
          { id: 'general', labelKey: 'general', to: '/settings' },
          {
            id: 'security',
            labelKey: 'security',
            children: [{ id: 'audit', labelKey: 'audit', to: '/settings/audit' }],
          },
        ],
      },
    ],
  },
];

export const allowAll = { can: () => true, isFeatureEnabled: () => true };

export function setupShellI18n(): void {
  if (!i18n.isInitialized) initI18n();
  addModuleResources('shell', shellLocales);
  addModuleResources('demo', demoLocales);
  void i18n.changeLanguage('vi');
}

/** matchMedia giả theo `min-width` để test/story ép breakpoint. */
export function stubViewport(width: number): void {
  window.matchMedia = ((query: string) => {
    const min = /min-width:\s*(\d+)px/.exec(query);
    return {
      matches: min ? width >= Number(min[1]) : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
  }) as unknown as typeof window.matchMedia;
}

export function ShellHarness({
  path = '/',
  manifests = demoManifests,
  ...props
}: Omit<AppShellProps, 'navigation'> & { path?: string; manifests?: ModuleManifest[] }) {
  const reg = buildRegistry(manifests, allowAll);
  const router = createMemoryRouter(
    [
      {
        element: <AppShell navigation={reg.navigation} {...props} />,
        children: [...reg.routes, notFoundRoute],
      },
    ],
    { initialEntries: [path] },
  );
  return <RouterProvider router={router} />;
}

/** Bọc story/test cần data router (useMatches) quanh một phần tử đơn lẻ. */
export function Routed({
  children,
  path = '/',
  handle,
}: {
  children: ReactNode;
  path?: string;
  handle?: RouteHandle;
}) {
  const [router] = useState(() =>
    createMemoryRouter([{ path: '*', element: children, handle }], { initialEntries: [path] }),
  );
  return <RouterProvider router={router} />;
}

/** jsdom thiếu vài API mà Radix Select cần. */
export function polyfillDom(): void {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.setPointerCapture ??= () => {};
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
}
