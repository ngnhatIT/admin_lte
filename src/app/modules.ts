// Composition root: danh sách module đăng ký tĩnh (PC-16). Thêm module = thêm một dòng ở đây.
import type { ModuleManifest } from '@/foundation/platform/registry';
import { accountManifest } from '@/modules/account';
import { auditManifest } from '@/modules/audit';
import { notificationsManifest } from '@/modules/notifications';
import { overviewManifest } from '@/modules/overview';
import { productsManifest } from '@/modules/products';
import { reportsManifest } from '@/modules/reports';
import { purchaseOrdersManifest } from '@/modules/purchase-orders';
import { rolesManifest } from '@/modules/roles';
import { searchManifest } from '@/modules/search';
import { settingsManifest } from '@/modules/settings';
import { usersManifest } from '@/modules/users';

export const manifests: ModuleManifest[] = [
  overviewManifest,
  usersManifest,
  productsManifest,
  reportsManifest,
  purchaseOrdersManifest,
  settingsManifest,
  rolesManifest,
  auditManifest,
  accountManifest,
  notificationsManifest,
  searchManifest,
];
