import { Users } from 'lucide-react';
import type { ModuleManifest } from '@/foundation/platform/registry';
import en from './locales/en.json';
import ja from './locales/ja.json';
import vi from './locales/vi.json';

export const usersManifest: ModuleManifest = {
  id: 'users',
  version: '0.1.0',
  namespace: 'users',
  labelKey: 'title',
  routes: [
    {
      path: '/users',
      tab: { kind: 'list' },
      lazy: () => import('./features/list/UsersListPage'),
      permission: 'users.read',
    },
    {
      path: '/users/new',
      tab: { kind: 'create', duplicateFrom: 'from' },
      lazy: () => import('./features/create/CreateUserPage'),
      permission: 'users.create',
      breadcrumbKey: 'crumb.new',
    },
    {
      path: '/users/:id',
      tab: { kind: 'detail', idParam: 'id' },
      lazy: () => import('./features/detail/UserDetailPage'),
      permission: 'users.read',
      breadcrumbKey: 'crumb.detail',
    },
    {
      path: '/users/:id/edit',
      tab: { kind: 'edit', idParam: 'id' },
      lazy: () => import('./features/edit/EditUserPage'),
      permission: 'users.update',
      breadcrumbKey: 'crumb.edit',
    },
  ],
  navigation: [
    {
      id: 'users',
      labelKey: 'title',
      to: '/users',
      icon: Users,
      group: 'business',
      permission: 'users.read',
    },
  ],
  quickActions: [
    { id: 'create', labelKey: 'create', to: '/users/new', permission: 'users.create' },
  ],
  permissions: [
    'users.read',
    'users.create',
    'users.update',
    'users.delete',
    'users.lock',
    'users.assign-role',
    'users.export',
  ],
  locales: { vi, ja, en },
};
