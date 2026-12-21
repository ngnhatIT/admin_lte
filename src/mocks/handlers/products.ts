import { http } from 'msw';
import type { Product } from '@/modules/products';
import { buildProducts } from '../fixtures/products';
import { changeOf, record } from './auditLog';
import { cmpDecimal, cmpTime } from './compare';
import { fail, guard, maybeNoReply, respond } from './common';
import { PRODUCT_CATEGORIES, type ProductInput } from '@/modules/products';

export const productsDb: Product[] = buildProducts();

/** Tồn kho tối đa 9 chữ số (cột INT an toàn). */
const MAX_STOCK = 999_999_999;
const SORTABLE = ['sku', 'name', 'category', 'price', 'stock', 'status', 'createdAt'] as const;
type SortKey = (typeof SORTABLE)[number];

/** So sánh trên giá trị raw; null xếp cuối; decimal so như số. */
function cmp(a: Product, b: Product, key: SortKey) {
  const x = a[key];
  const y = b[key];
  if (x === null && y === null) return 0;
  if (x === null) return 1;
  if (y === null) return -1;
  if (key === 'price') return cmpDecimal(String(x), String(y));
  if (key === 'createdAt') return cmpTime(String(x), String(y));
  return x < y ? -1 : x > y ? 1 : 0;
}

/** P0-8: allowlist field ghi được; bỏ id/createdAt... do client gửi thừa. */
const WRITABLE = [
  'sku',
  'name',
  'category',
  'price',
  'stock',
  'status',
  'unit',
  'description',
] as const;
const clean = (body: unknown): Partial<ProductInput> => {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  return Object.fromEntries(WRITABLE.filter((k) => b[k] !== undefined).map((k) => [k, b[k]]));
};

/** Validate phía server (field nào gửi lên thì kiểm field đó). Decimal là chuỗi, stock null = không theo dõi. */
function validate(input: Partial<ProductInput>, current?: Product) {
  const errors: Record<string, string> = {};
  const v = input as Record<string, unknown>;
  for (const k of ['sku', 'name', 'category', 'price', 'status', 'unit'])
    if (v[k] !== undefined && typeof v[k] !== 'string') errors[k] = 'Giá trị không hợp lệ.';
  if (v.description !== undefined && v.description !== null && typeof v.description !== 'string')
    errors.description = 'Giá trị không hợp lệ.';
  if (
    input.status !== undefined &&
    !errors.status &&
    !['active', 'discontinued'].includes(input.status)
  )
    errors.status = 'Trạng thái không hợp lệ.';
  if (Object.keys(errors).length) return errors;
  if (input.sku !== undefined) {
    if (!/^\d{4,12}$/.test(input.sku)) errors.sku = 'SKU gồm 4–12 chữ số.';
    else if (productsDb.some((p) => p.sku === input.sku && p.id !== current?.id))
      errors.sku = 'SKU này đã tồn tại.';
  }
  if (input.name !== undefined && !input.name.trim()) errors.name = 'Vui lòng nhập tên sản phẩm.';
  if (input.category !== undefined && !PRODUCT_CATEGORIES.includes(input.category))
    errors.category = 'Nhóm không hợp lệ.';
  if (input.price !== undefined && !/^\d+(\.\d{1,3})?$/.test(input.price))
    errors.price = 'Nhập số, tối đa 3 chữ số thập phân.';
  if (
    input.stock !== undefined &&
    input.stock !== null &&
    !(Number.isInteger(input.stock) && input.stock >= 0 && input.stock <= MAX_STOCK)
  )
    errors.stock = `Tồn kho là số nguyên từ 0 đến ${MAX_STOCK.toLocaleString('en-US')}.`;
  if (input.unit !== undefined && !input.unit.trim()) errors.unit = 'Vui lòng nhập đơn vị tính.';
  return errors;
}

export const productsHandlers = [
  http.post('*/api/products', async ({ request }) => {
    const sim = await guard(request, 'products.create');
    if (sim) return sim;
    const input = clean(await request.json().catch(() => null)) as ProductInput;
    const errors = validate(input);
    for (const k of ['sku', 'name', 'category', 'price', 'unit'] as const) {
      if (input[k] === undefined && !errors[k]) errors[k] = 'Trường này là bắt buộc.';
    }
    if (Object.keys(errors).length) return fail(request, 422, 'VALIDATION', errors);
    const now = new Date().toISOString();
    const id = `p${Math.max(0, ...productsDb.map((p) => Number(p.id.slice(1)))) + 1}`;
    const product: Product = {
      ...input,
      status: input.status ?? 'active',
      description: input.description ?? null,
      stock: input.stock ?? null,
      id,
      createdAt: now,
      updatedAt: now,
      version: '1',
    };
    productsDb.push(product);
    record('create', 'products', product.sku);
    await maybeNoReply();
    return respond(request, product, { status: 201 });
  }),

  // DG-14: kiểm lại quyền và điều kiện từng bản ghi, trả kết quả theo từng bản ghi.
  http.post('*/api/products/bulk', async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as { action?: string; ids?: string[] };
    const sim = await guard(
      request,
      body.action === 'delete' ? 'products.delete' : 'products.update',
    );
    if (sim) return sim;
    if ((body.action !== 'discontinue' && body.action !== 'delete') || !Array.isArray(body.ids))
      return fail(request, 400, 'BAD_REQUEST');
    const results = body.ids.map((id) => {
      const p = productsDb.find((x) => x.id === id);
      if (!p) return { id, ok: false, code: 'NOT_FOUND' };
      const label = `${p.sku} ${p.name}`;
      if (body.action === 'delete') {
        record('delete', 'products', p.sku);
        productsDb.splice(productsDb.indexOf(p), 1);
        return { id, ok: true, label };
      }
      if (p.status === 'discontinued')
        return { id, ok: false, code: 'ALREADY_DISCONTINUED', label };
      const patch = { status: 'discontinued' as const };
      const change = changeOf(p, patch);
      Object.assign(p, patch, {
        version: String(Number(p.version) + 1),
        updatedAt: new Date().toISOString(),
      });
      record('update', 'products', p.sku, { change });
      return { id, ok: true, label };
    });
    await maybeNoReply();
    return respond(request, { results });
  }),

  http.patch('*/api/products/:id', async ({ request, params }) => {
    const sim = await guard(request, 'products.update');
    if (sim) return sim;
    const p = productsDb.find((x) => x.id === params.id);
    if (!p) return fail(request, 404, 'NOT_FOUND');
    // U1: ghi đè im lặng bị chặn; thiếu hoặc lệch version → 412.
    if (request.headers.get('If-Match') !== p.version) return fail(request, 412, 'CONFLICT');
    const patch = clean(await request.json().catch(() => null));
    const errors = validate(patch, p);
    if (Object.keys(errors).length) return fail(request, 422, 'VALIDATION', errors);
    const change = changeOf(p, patch);
    Object.assign(p, patch, {
      version: String(Number(p.version) + 1),
      updatedAt: new Date().toISOString(),
    });
    record('update', 'products', p.sku, { change });
    await maybeNoReply();
    return respond(request, p);
  }),

  http.delete('*/api/products/:id', async ({ request, params }) => {
    const sim = await guard(request, 'products.delete');
    if (sim) return sim;
    const i = productsDb.findIndex((x) => x.id === params.id);
    if (i < 0) return fail(request, 404, 'NOT_FOUND');
    record('delete', 'products', productsDb[i]!.sku);
    productsDb.splice(i, 1);
    await maybeNoReply();
    return respond(request, null, { status: 204 });
  }),

  http.get('*/api/products/:id', async ({ request, params }) => {
    const sim = await guard(request, 'products.read');
    if (sim) return sim;
    const p = productsDb.find((x) => x.id === params.id);
    return p
      ? respond(request, p, { headers: { ETag: p.version } })
      : fail(request, 404, 'NOT_FOUND');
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
