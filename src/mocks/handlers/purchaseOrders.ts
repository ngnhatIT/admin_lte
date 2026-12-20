// Đơn mua hàng (Roadmap 38, phần không phụ thuộc quy tắc nghiệp vụ): chỉ Nháp, không thành tiền.
import { http } from 'msw';
import { MAX_LINES, type PurchaseOrder, type PurchaseOrderInput } from '@/modules/purchase-orders';
import { buildPurchaseOrders } from '../fixtures/purchaseOrders';
import { record } from './auditLog';
import { currentAccount, fail, guard, maybeNoReply, respond } from './common';
import { productsDb } from './products';

interface Stored extends Omit<PurchaseOrder, 'lines'> {
  lines: { sku: string; quantity: number }[];
}

const code = (n: number) => `PO-${String(n).padStart(6, '0')}`;
let db: Stored[] = [];
export function resetPurchaseOrders() {
  db = buildPurchaseOrders().map(({ n, ...s }) => ({
    ...s,
    id: `po${n}`,
    code: code(n),
    status: 'draft',
    updatedAt: s.createdAt,
  }));
}
resetPurchaseOrders();
export const purchaseOrdersDb = () => db;

/** Tên và đơn vị tra lúc đọc, để đổi tên sản phẩm thì đơn hiện tên mới. */
const view = (o: Stored): PurchaseOrder => ({
  ...o,
  lines: o.lines.map((l) => {
    const p = productsDb.find((x) => x.sku === l.sku);
    return { ...l, productName: p?.name ?? null, unit: p?.unit ?? null };
  }),
});

/** Kiểm tra phía server: không tin client (trust boundary). */
export function validatePo(input: unknown) {
  const errors: Record<string, string> = {};
  const v = (input ?? {}) as Partial<PurchaseOrderInput>;
  if (typeof v.supplier !== 'string' || !v.supplier.trim())
    errors.supplier = 'Vui lòng nhập nhà cung cấp.';
  else if (v.supplier.length > 200) errors.supplier = 'Tối đa 200 ký tự.';
  if (v.expectedDate != null && !/^\d{4}-\d{2}-\d{2}$/.test(String(v.expectedDate)))
    errors.expectedDate = 'Ngày không hợp lệ.';
  if (v.note != null && (typeof v.note !== 'string' || v.note.length > 1000))
    errors.note = 'Tối đa 1000 ký tự.';
  if (!Array.isArray(v.lines) || v.lines.length === 0) errors.lines = 'Cần ít nhất một dòng hàng.';
  else if (v.lines.length > MAX_LINES) errors.lines = `Tối đa ${MAX_LINES} dòng.`;
  else {
    const seen = new Set<string>();
    v.lines.forEach((l, i) => {
      const sku = typeof l?.sku === 'string' ? l.sku : '';
      if (!productsDb.some((p) => p.sku === sku))
        errors[`lines.${i}.sku`] = 'Không tìm thấy sản phẩm có SKU này.';
      else if (seen.has(sku)) errors[`lines.${i}.sku`] = 'SKU đã có ở dòng khác.';
      seen.add(sku);
      if (!(Number.isInteger(l?.quantity) && l.quantity >= 1 && l.quantity <= 1_000_000))
        errors[`lines.${i}.quantity`] = 'Số lượng là số nguyên từ 1.';
    });
  }
  return errors;
}

const clean = (v: PurchaseOrderInput) => ({
  supplier: v.supplier.trim(),
  expectedDate: v.expectedDate ?? null,
  note: v.note?.trim() || null,
  lines: v.lines.map((l) => ({ sku: l.sku, quantity: l.quantity })),
});

export const purchaseOrdersHandlers = [
  http.get('*/api/purchase-orders/:id', async ({ request, params }) => {
    const sim = await guard(request, 'purchaseOrders.read');
    if (sim) return sim;
    const o = db.find((x) => x.id === params.id);
    return o ? respond(request, view(o)) : fail(request, 404, 'NOT_FOUND');
  }),

  http.get('*/api/purchase-orders', async ({ request }) => {
    const sim = await guard(request, 'purchaseOrders.read');
    if (sim) return sim;
    const q = new URL(request.url).searchParams;
    const search = (q.get('search') ?? '').trim().toLowerCase();
    const pageSize = Math.min(100, Math.max(1, Number(q.get('pageSize')) || 25));
    const page = Math.max(1, Number(q.get('page')) || 1);
    const [key = 'createdAt', dir = 'desc'] = (q.get('sort') ?? 'createdAt:desc')
      .split(',')[0]!
      .split(':');
    const SORTABLE = ['code', 'supplier', 'expectedDate', 'createdAt'] as const;
    const k = (SORTABLE as readonly string[]).includes(key)
      ? (key as (typeof SORTABLE)[number])
      : 'createdAt';
    const rows = db
      .filter((o) => !search || [o.code, o.supplier].some((s) => s.toLowerCase().includes(search)))
      .sort((a, b) => {
        const x = a[k];
        const y = b[k];
        if (x === y) return a.id < b.id ? -1 : 1;
        if (x === null) return 1; // null xếp cuối
        if (y === null) return -1;
        return (x < y ? -1 : 1) * (dir === 'desc' ? -1 : 1);
      });
    return respond(request, {
      rows: rows.slice((page - 1) * pageSize, page * pageSize).map(view),
      pageInfo: { page, pageSize, totalCount: rows.length },
    });
  }),

  http.post('*/api/purchase-orders', async ({ request }) => {
    const sim = await guard(request, 'purchaseOrders.create');
    if (sim) return sim;
    const input = (await request.json()) as PurchaseOrderInput;
    const errors = validatePo(input);
    if (Object.keys(errors).length) return fail(request, 422, 'VALIDATION', errors);
    const n = Math.max(0, ...db.map((o) => Number(o.id.slice(2)))) + 1;
    const now = new Date().toISOString();
    const o: Stored = {
      ...clean(input),
      id: `po${n}`,
      code: code(n),
      status: 'draft',
      createdBy: currentAccount()?.name ?? '',
      createdAt: now,
      updatedAt: now,
    };
    db.push(o);
    record('create', 'purchaseOrders', o.code);
    await maybeNoReply();
    return respond(request, view(o), { status: 201 });
  }),

  http.patch('*/api/purchase-orders/:id', async ({ request, params }) => {
    const sim = await guard(request, 'purchaseOrders.update');
    if (sim) return sim;
    const o = db.find((x) => x.id === params.id);
    if (!o) return fail(request, 404, 'NOT_FOUND');
    const input = (await request.json()) as PurchaseOrderInput;
    const errors = validatePo(input);
    if (Object.keys(errors).length) return fail(request, 422, 'VALIDATION', errors);
    Object.assign(o, clean(input), { updatedAt: new Date().toISOString() });
    record('update', 'purchaseOrders', o.code);
    await maybeNoReply();
    return respond(request, view(o));
  }),
];
