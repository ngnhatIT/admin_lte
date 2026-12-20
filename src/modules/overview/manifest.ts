import { LayoutDashboard } from 'lucide-react';
import type { ModuleManifest } from '@/foundation/platform/registry';
import en from './locales/en.json';
import ja from './locales/ja.json';
import vi from './locales/vi.json';

export const overviewManifest: ModuleManifest = {
  id: 'overview',
  version: '0.1.0',
  namespace: 'overview',
  labelKey: 'title',
  routes: [
    {
      path: '/',
      tab: { kind: 'main', fixed: true },
      lazy: () => import('./OverviewPage'),
      permission: 'overview.read',
    },
  ],
  navigation: [
    {
      id: 'overview',
      labelKey: 'title',
      to: '/',
      icon: LayoutDashboard,
      group: 'workspace',
      permission: 'overview.read',
    },
  ],
  permissions: ['overview.read'],
  locales: { vi, ja, en },
};
