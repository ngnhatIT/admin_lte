import { ClipboardList } from 'lucide-react';
import type { ModuleManifest } from '@/foundation/platform/registry';
import en from './locales/en.json';
import ja from './locales/ja.json';
import vi from './locales/vi.json';

/** Đơn mua hàng (Roadmap 38, phần chưa cần quy tắc nghiệp vụ). Mock: Administrator, Manager. */
export const purchaseOrdersManifest: ModuleManifest = {
  id: 'purchase-orders',
  version: '0.1.0',
  namespace: 'purchaseOrders',
  labelKey: 'title',
  routes: [
    {
      path: '/purchase-orders',
      tab: { kind: 'list' },
      lazy: () => import('./features/list/PurchaseOrdersListPage'),
      permission: 'purchase-orders.read',
    },
    {
      path: '/purchase-orders/new',
      tab: { kind: 'create' },
      lazy: () => import('./features/create/CreatePurchaseOrderPage'),
      permission: 'purchase-orders.create',
      breadcrumbKey: 'crumb.new',
    },
    {
      path: '/purchase-orders/:id',
      tab: { kind: 'detail', idParam: 'id' },
      lazy: () => import('./features/detail/PurchaseOrderDetailPage'),
      permission: 'purchase-orders.read',
      breadcrumbKey: 'crumb.detail',
    },
    {
      path: '/purchase-orders/:id/edit',
      tab: { kind: 'edit', idParam: 'id' },
      lazy: () => import('./features/edit/EditPurchaseOrderPage'),
      permission: 'purchase-orders.update',
      breadcrumbKey: 'crumb.edit',
    },
  ],
  navigation: [
    {
      id: 'purchase-orders',
      labelKey: 'title',
      to: '/purchase-orders',
      icon: ClipboardList,
      group: 'business',
      permission: 'purchase-orders.read',
    },
  ],
  permissions: [
    'purchase-orders.read',
    'purchase-orders.create',
    'purchase-orders.update',
    'purchase-orders.approve',
    'purchase-orders.export',
  ],
  locales: { vi, ja, en },
};
