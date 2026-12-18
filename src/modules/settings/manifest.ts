import { Settings } from 'lucide-react';
import type { ModuleManifest } from '@/foundation/platform/registry';
import en from './locales/en.json';
import ja from './locales/ja.json';
import vi from './locales/vi.json';

export const settingsManifest: ModuleManifest = {
  id: 'settings',
  version: '0.1.0',
  namespace: 'settings',
  labelKey: 'title',
  routes: [
    {
      path: '/settings',
      tab: { kind: 'main' },
      lazy: () => import('./features/main/SettingsPage'),
      permission: 'settings.read',
    },
  ],
  navigation: [
    {
      id: 'settings',
      labelKey: 'title',
      to: '/settings',
      icon: Settings,
      group: 'administration',
      permission: 'settings.read',
    },
  ],
  permissions: ['settings.read', 'settings.update'],
  locales: { vi, ja, en },
};
