import { http } from 'msw';
import { accounts } from '../fixtures/accounts';
import { guard, respond } from './common';

/** Mỗi vai trò lấy quyền của tài khoản thử đầu tiên mang vai trò đó (mock: một tài khoản mỗi vai trò). */
export const rolesHandlers = [
  http.get('*/api/roles', async ({ request }) => {
    const sim = await guard(request, 'roles.read');
    if (sim) return sim;
    const all = [...new Set(accounts.flatMap((a) => a.permissions))];
    const resources = [...new Set(all.map((p) => p.split('.')[0]))];
    // Gom theo resource để ma trận dễ đọc; trong cùng resource giữ thứ tự xuất hiện.
    const permissions = resources.flatMap((r) => all.filter((p) => p.startsWith(`${r}.`)));
    return respond(request, {
      permissions,
      roles: accounts.map((a) => ({ id: a.role, permissions: a.permissions })),
    });
  }),
];
