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
      path: '/products/new',
      tab: { kind: 'create', duplicateFrom: 'from' },
      lazy: () => import('./features/create/CreateProductPage'),
      permission: 'products.create',
      breadcrumbKey: 'crumb.new',
    },
    {
      path: '/products/:id',
      tab: { kind: 'detail', idParam: 'id' },
      lazy: () => import('./features/detail/ProductDetailPage'),
      permission: 'products.read',
      breadcrumbKey: 'crumb.detail',
    },
    {
      path: '/products/:id/edit',
      tab: { kind: 'edit', idParam: 'id' },
      lazy: () => import('./features/edit/EditProductPage'),
      permission: 'products.update',
      breadcrumbKey: 'crumb.edit',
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
  permissions: [
    'products.read',
    'products.create',
    'products.update',
    'products.delete',
    'products.export',
  ],
  locales: { vi, ja, en },
};
