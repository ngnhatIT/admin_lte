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
    {
      path: '/roles/new',
      tab: { kind: 'create' },
      lazy: () => import('./features/create/CreateRolePage'),
      permission: 'roles.create',
      breadcrumbKey: 'crumb.new',
    },
    {
      path: '/roles/:id',
      tab: { kind: 'detail', idParam: 'id' },
      lazy: () => import('./features/detail/RoleDetailPage'),
      permission: 'roles.read',
      breadcrumbKey: 'crumb.detail',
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
  permissions: ['roles.read', 'roles.create', 'roles.update', 'roles.delete'],
  locales: { vi, ja, en },
};
