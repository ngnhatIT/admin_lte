import { Package } from 'lucide-react';
import type { ModuleManifest } from '@/foundation/platform/registry';
import en from './locales/en.json';
import ja from './locales/ja.json';
import vi from './locales/vi.json';

export const productsManifest: ModuleManifest = {
  id: 'products',
  version: '0.1.0',
  namespace: 'products',
  labelKey: 'title',
  routes: [
    {
      path: '/products',
      tab: { kind: 'list' },
      lazy: () => import('./features/list/ProductsListPage'),
      permission: 'products.read',
    },
    {
      path: '/products/:id',
      tab: { kind: 'detail', idParam: 'id' },
      lazy: () => import('./features/detail/ProductDetailPage'),
      permission: 'products.read',
      breadcrumbKey: 'crumb.detail',
    },
  ],
  navigation: [
    {
      id: 'products',
      labelKey: 'title',
      to: '/products',
      icon: Package,
      group: 'business',
      permission: 'products.read',
    },
  ],
  permissions: ['products.read', 'products.update'],
  locales: { vi, ja, en },
};
