import { http } from 'msw';
import type { Product } from '@/modules/products';
import { buildProducts } from '../fixtures/products';
import { fail, guard, respond } from './common';

export const productsDb: Product[] = buildProducts();

const SORTABLE = ['sku', 'name', 'category', 'price', 'stock', 'status', 'createdAt'] as const;
type SortKey = (typeof SORTABLE)[number];

/** So sánh trên giá trị raw; null xếp cuối; decimal so như số. */
function cmp(a: Product, b: Product, key: SortKey) {
  const x = a[key];
  const y = b[key];
  if (x === null && y === null) return 0;
  if (x === null) return 1;
  if (y === null) return -1;
  if (key === 'price') return Number(x) - Number(y);
  return x < y ? -1 : x > y ? 1 : 0;
}

export const productsHandlers = [
  http.get('*/api/products/:id', async ({ request, params }) => {
    const sim = await guard(request, 'products.read');
    if (sim) return sim;
    const p = productsDb.find((x) => x.id === params.id);
    return p ? respond(request, p) : fail(request, 404, 'NOT_FOUND');
  }),

  http.get('*/api/products', async ({ request }) => {
    const sim = await guard(request, 'products.read');
    if (sim) return sim;
    const q = new URL(request.url).searchParams;
    const search = (q.get('search') ?? '').trim().toLowerCase();
    const pageSize = Math.min(100, Math.max(1, Number(q.get('pageSize')) || 25));
    const page = Math.max(1, Number(q.get('page')) || 1);
    let rows = productsDb.filter(
      (p) =>
        (!q.get('category') || p.category === q.get('category')) &&
        (!q.get('status') || p.status === q.get('status')) &&
        (!search || [p.name, p.sku].some((v) => v.toLowerCase().includes(search))),
    );
    const sorts = (q.get('sort') ?? 'sku:asc')
      .split(',')
      .map((s) => s.split(':') as [string, string?])
      .filter((s): s is [SortKey, string?] => (SORTABLE as readonly string[]).includes(s[0]));
    const num = (p: Product) => Number(p.id.slice(1));
    rows = [...rows].sort((a, b) => {
      for (const [key, dir] of sorts) {
        const c = cmp(a, b, key);
        if (c) return dir === 'desc' ? -c : c;
      }
      return num(a) - num(b); // tie-breaker ổn định
    });
    return respond(request, {
      rows: rows.slice((page - 1) * pageSize, page * pageSize),
      pageInfo: { page, pageSize, totalCount: rows.length },
    });
  }),
];
