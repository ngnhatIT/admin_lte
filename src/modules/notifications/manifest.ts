import type { ModuleManifest } from '@/foundation/platform/registry';
import en from './locales/en.json';
import ja from './locales/ja.json';
import vi from './locales/vi.json';

/** Mọi vai trò có thông báo (design §5.5); lối vào là chuông ở header nên không có mục menu. */
export const notificationsManifest: ModuleManifest = {
  id: 'notifications',
  version: '0.1.0',
  namespace: 'notifications',
  labelKey: 'title',
  routes: [
    {
      path: '/notifications',
      tab: { kind: 'list' },
      lazy: () => import('./features/NotificationsPage'),
    },
  ],
  navigation: [],
  permissions: [],
  locales: { vi, ja, en },
};
