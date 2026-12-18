import { http } from 'msw';
import { currentAccount, guard, respond } from './common';
import { productsDb } from './products';
import { userStats } from './users';

/** Backend chỉ trả phần dữ liệu mà tài khoản được xem (DG-09, PC-11): client không tự lọc. */
export const overviewHandlers = [
  http.get('*/api/overview', async ({ request }) => {
    const sim = await guard(request, 'overview.read');
    if (sim) return sim;
    const can = (p: string) => currentAccount()?.permissions.includes(p) ?? false;
    return respond(request, {
      ...(can('users.read') ? { users: userStats() } : {}),
      ...(can('products.read')
        ? {
            products: {
              total: productsDb.length,
              active: productsDb.filter((p) => p.status === 'active').length,
            },
          }
        : {}),
    });
  }),
];
