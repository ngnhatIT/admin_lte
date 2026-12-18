// Composition root: danh sách module đăng ký tĩnh (PC-16). Thêm module = thêm một dòng ở đây.
import type { ModuleManifest } from '@/foundation/platform/registry';
import { overviewManifest } from '@/modules/overview';
import { productsManifest } from '@/modules/products';
import { settingsManifest } from '@/modules/settings';
import { usersManifest } from '@/modules/users';

export const manifests: ModuleManifest[] = [
  overviewManifest,
  usersManifest,
  productsManifest,
  settingsManifest,
];
