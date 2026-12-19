import { ScrollText } from 'lucide-react';
import type { ModuleManifest } from '@/foundation/platform/registry';
import en from './locales/en.json';
import ja from './locales/ja.json';
import vi from './locales/vi.json';

export const auditManifest: ModuleManifest = {
  id: 'audit',
  version: '0.1.0',
  namespace: 'audit',
  labelKey: 'title',
  routes: [
    {
      path: '/audit',
      tab: { kind: 'list' },
      lazy: () => import('./features/list/AuditListPage'),
      permission: 'audit.read',
    },
  ],
  navigation: [
    {
      id: 'audit',
      labelKey: 'title',
      to: '/audit',
      icon: ScrollText,
      group: 'administration',
      permission: 'audit.read',
    },
  ],
  permissions: ['audit.read'],
  locales: { vi, ja, en },
};
