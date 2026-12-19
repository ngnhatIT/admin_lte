import type { ModuleManifest } from '@/foundation/platform/registry';
import en from './locales/en.json';
import ja from './locales/ja.json';
import vi from './locales/vi.json';

/** Hồ sơ của chính người đăng nhập: không có mục menu (mở từ tên người dùng ở chân sidebar), không đòi quyền riêng. */
export const accountManifest: ModuleManifest = {
  id: 'account',
  version: '0.1.0',
  namespace: 'account',
  labelKey: 'title',
  routes: [
    {
      path: '/account',
      tab: { kind: 'main' },
      lazy: () => import('./features/main/AccountPage'),
    },
  ],
  navigation: [],
  permissions: [],
  locales: { vi, ja, en },
};
