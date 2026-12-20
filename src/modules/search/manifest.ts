import type { ModuleManifest } from '@/foundation/platform/registry';
import en from './locales/en.json';
import ja from './locales/ja.json';
import vi from './locales/vi.json';

/** Lối vào là ô tìm kiếm ở header; server tự lọc nhóm theo quyền nên route không cần quyền riêng. */
export const searchManifest: ModuleManifest = {
  id: 'search',
  version: '0.1.0',
  namespace: 'search',
  labelKey: 'title',
  routes: [{ path: '/search', lazy: () => import('./features/SearchPage') }],
  navigation: [],
  permissions: [],
  locales: { vi, ja, en },
};
