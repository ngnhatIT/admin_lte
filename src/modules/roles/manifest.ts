import { ShieldCheck } from 'lucide-react';
import type { ModuleManifest } from '@/foundation/platform/registry';
import en from './locales/en.json';
import ja from './locales/ja.json';
import vi from './locales/vi.json';

export const rolesManifest: ModuleManifest = {
  id: 'roles',
  version: '0.1.0',
  namespace: 'roles',
  labelKey: 'title',
  routes: [
    {
      path: '/roles',
      tab: { kind: 'main' },
      lazy: () => import('./features/matrix/RolesPage'),
      permission: 'roles.read',
    },
  ],
  navigation: [
    {
      id: 'roles',
      labelKey: 'title',
      to: '/roles',
      icon: ShieldCheck,
      group: 'administration',
      permission: 'roles.read',
    },
  ],
  permissions: ['roles.read'],
  locales: { vi, ja, en },
};
