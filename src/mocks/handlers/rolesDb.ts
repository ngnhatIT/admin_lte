// Kho vai trò của mock. Bốn vai trò hệ thống lấy quyền từ tài khoản thử mang vai trò đó; không sửa/xóa được.
import type { Role } from '@/modules/roles';
import { accounts } from '../fixtures/accounts';

const SYSTEM_NAMES: Record<string, string> = {
  administrator: 'Quản trị viên',
  manager: 'Quản lý',
  operator: 'Vận hành',
  viewer: 'Chỉ xem',
};
const T0 = '2026-01-05T08:00:00+07:00';

export const buildRoles = (): Role[] =>
  accounts.map((a) => ({
    id: a.role,
    name: SYSTEM_NAMES[a.role] ?? a.role,
    system: true,
    description: null,
    permissions: [...a.permissions],
    userCount: 0,
    createdAt: T0,
    updatedAt: T0,
    version: '1',
  }));

export let rolesDb: Role[] = buildRoles();
export const resetRoles = () => (rolesDb = buildRoles());

/** Danh mục quyền, gom theo resource để ma trận dễ đọc. */
export function catalog(): string[] {
  const all = [...new Set(accounts.flatMap((a) => a.permissions))];
  const resources = [...new Set(all.map((p) => p.split('.')[0]))];
  return resources.flatMap((r) => all.filter((p) => p.startsWith(`${r}.`)));
}

/** Biên tin cậy (P0-1, R1): người gọi chỉ cấp được tập quyền nằm trong quyền của chính họ. */
export const canGrant = (perms: readonly string[], caller: readonly string[]) =>
  perms.every((p) => caller.includes(p));
