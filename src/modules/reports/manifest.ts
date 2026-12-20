import { ChartColumn } from 'lucide-react';
import type { ModuleManifest } from '@/foundation/platform/registry';
import en from './locales/en.json';
import ja from './locales/ja.json';
import vi from './locales/vi.json';

/** Quyền mới `reports.read` (mock: Administrator, Manager). */
export const reportsManifest: ModuleManifest = {
  id: 'reports',
  version: '0.1.0',
  namespace: 'reports',
  labelKey: 'title',
  routes: [
    {
      path: '/reports',
      tab: { kind: 'main' },
      lazy: () => import('./features/ReportsPage'),
      permission: 'reports.read',
    },
  ],
  navigation: [
    {
      id: 'reports',
      labelKey: 'title',
      to: '/reports',
      icon: ChartColumn,
      group: 'business',
      permission: 'reports.read',
    },
  ],
  permissions: ['reports.read'],
  locales: { vi, ja, en },
};
