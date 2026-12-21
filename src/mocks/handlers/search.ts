// Tìm kiếm toàn cục và tra nhãn cho Yêu thích/Gần đây (design §5.5). Server chỉ trả loại người dùng có quyền đọc.
import { http } from 'msw';
import type { MockAccount } from '../fixtures/accounts';
import { currentAccount, guard, respond } from './common';
import { productsDb } from './products';
import { purchaseOrdersDb } from './purchaseOrders';
import { rolesDb } from './rolesDb';
import { usersDb } from './users';

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

interface Hit {
  id: string;
  label: string;
  secondary: string | null;
}
type Source = {
  type: 'users' | 'products' | 'roles' | 'purchaseOrders';
  permission: string;
  all: () => { hit: Hit; text: string[] }[];
};

const SOURCES: Source[] = [
  {
    type: 'users',
    permission: 'users.read',
    all: () =>
      usersDb().map((u) => ({
        hit: { id: u.id, label: u.name, secondary: `${u.code} · ${u.email}` },
        text: [u.name, u.code, u.email],
      })),
  },
  {
    type: 'products',
    permission: 'products.read',
    all: () =>
      productsDb.map((p) => ({
        hit: { id: p.id, label: p.name, secondary: p.sku },
        text: [p.name, p.sku],
      })),
  },
  {
    type: 'roles',
    permission: 'roles.read',
    all: () =>
      rolesDb.map((r) => ({
        hit: { id: r.id, label: r.name, secondary: null },
        text: [r.name],
      })),
  },
  {
    type: 'purchaseOrders',
    permission: 'purchase-orders.read',
    all: () =>
      purchaseOrdersDb().map((o) => ({
        hit: { id: o.id, label: o.code, secondary: o.supplier },
        text: [o.code, o.supplier],
      })),
  },
];

const readable = (a: MockAccount) => SOURCES.filter((s) => a.permissions.includes(s.permission));

export const searchHandlers = [
  http.get('*/api/search', async ({ request }) => {
    const sim = await guard(request);
    if (sim) return sim;
    const q = norm((new URL(request.url).searchParams.get('q') ?? '').trim());
    const groups = readable(currentAccount()!).map((s) => {
      const hits = q ? s.all().filter((x) => x.text.some((t) => norm(t).includes(q))) : [];
      return { type: s.type, total: hits.length, items: hits.slice(0, 5).map((x) => x.hit) };
    });
    return respond(request, { groups });
  }),

  // ?refs=users:u1,products:p3,purchase-orders:po1 → chỉ trả bản ghi còn tồn tại và người dùng còn quyền đọc.
  // Loại trong ref là tiền tố quyền đọc (`<loại>.read`), trùng SHORTCUT_TYPES của client.
  http.get('*/api/lookup', async ({ request }) => {
    const sim = await guard(request);
    if (sim) return sim;
    const sources = readable(currentAccount()!);
    const refs = (new URL(request.url).searchParams.get('refs') ?? '')
      .split(',')
      .filter(Boolean)
      .slice(0, 50);
    const items = refs.flatMap((ref) => {
      const [type, id] = ref.split(':');
      const hit = sources
        .find((s) => s.permission === `${type}.read`)
        ?.all()
        .find((x) => x.hit.id === id)?.hit;
      return hit ? [{ ref, label: hit.label }] : [];
    });
    return respond(request, { items });
  }),
];
