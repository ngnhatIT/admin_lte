// Đơn mua hàng theo quy tắc PO-R01…R12 (docs/superpowers/plans/2026-12-20-eaf-v2-step-38.md).
// Server tính tiền, quyết định thao tác được phép và chặn chuyển trạng thái sai; client không được tin.
import { http } from 'msw';
import {
  CURRENCY,
  MAX_LINES,
  PRICE_RE,
  REASON_MAX,
  TAX_RATES,
  computeTotals,
  type PurchaseOrder,
  type PurchaseOrderAction,
  type PurchaseOrderInput,
  type PurchaseOrderStatus,
  type TaxRate,
  type TransitionAction,
  type TransitionInput,
} from '@/modules/purchase-orders';
import type { MockAccount } from '../fixtures/accounts';
import { buildPurchaseOrders } from '../fixtures/purchaseOrders';
import { record } from './auditLog';
import { currentAccount, fail, guard, maybeNoReply, respond } from './common';
import { cmpDecimal, cmpTime, isRealDate, todayInBusinessZone } from './compare';
import { productsDb } from './products';

interface StoredLine {
  sku: string;
  quantity: number;
  unitPrice: string;
  taxRate: TaxRate;
}
interface Stored {
  id: string;
  code: string;
  supplier: string;
  expectedDate: string | null;
  note: string | null;
  status: PurchaseOrderStatus;
  lines: StoredLine[];
  rejectionReason: string | null;
  cancelReason: string | null;
  createdById: string;
  /** PO-R05: mọi người đã lập/sửa nội dung đơn; không ai trong số này được duyệt. */
  editorIds: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  version: string;
  submittedAt: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
}

/** PO-R06: hạn mức duyệt (cent) theo vai trò; null = không giới hạn. */
export const APPROVAL_LIMIT_CENTS: Partial<Record<MockAccount['role'], bigint | null>> = {
  administrator: null,
  manager: 1_000_000n,
};
const EDITABLE: PurchaseOrderStatus[] = ['draft', 'rejected'];
const TRANSITIONS: TransitionAction[] = ['submit', 'approve', 'reject', 'cancel'];
const CANCELLABLE: PurchaseOrderStatus[] = ['draft', 'submitted', 'rejected'];

const code = (n: number) => `PO-${String(n).padStart(6, '0')}`;
// PO-R03: "hôm nay" theo múi giờ nghiệp vụ, không theo giờ trình duyệt.
const today = (d = new Date()) => todayInBusinessZone(d);

let db: Stored[] = [];
/** U3: Idempotency-Key → id đơn đã tạo (tạo trùng cùng khóa trả lại đơn cũ, không tạo thêm). */
let created = new Map<string, string>();
export function resetPurchaseOrders() {
  created = new Map();
  db = buildPurchaseOrders().map(({ n, ...s }) => {
    const decided = s.status === 'approved' || s.status === 'rejected';
    return {
      ...s,
      id: `po${n}`,
      code: code(n),
      editorIds: [s.createdById],
      updatedAt: s.createdAt,
      version: '1',
      submittedAt: s.status === 'draft' ? null : s.createdAt,
      decidedAt: decided ? s.createdAt : null,
    };
  });
}
resetPurchaseOrders();
export const purchaseOrdersDb = () => db;

/** Thao tác được phép và lý do chặn duyệt, theo người đang đăng nhập (PO-R01, R04–R06). */
function access(o: Stored, a: MockAccount | undefined, totalCents: bigint) {
  const can = (p: string) => !!a?.permissions.includes(`purchase-orders.${p}`);
  const actions: PurchaseOrderAction[] = [];
  let approvalBlock: PurchaseOrder['approvalBlock'] = null;
  if (can('update') && EDITABLE.includes(o.status)) actions.push('edit');
  if (can('update') && o.status === 'draft') actions.push('submit');
  if (can('approve') && o.status === 'submitted' && a) {
    const limit = a.role in APPROVAL_LIMIT_CENTS ? APPROVAL_LIMIT_CENTS[a.role]! : 0n;
    if (o.editorIds.includes(a.id)) approvalBlock = { reason: 'own' };
    else {
      if (limit != null && totalCents > limit)
        approvalBlock = { reason: 'limit', limit: computeLimit(limit) };
      else actions.push('approve');
      actions.push('reject'); // vượt hạn mức vẫn từ chối được (PO-R06)
    }
  }
  if (can('update') && CANCELLABLE.includes(o.status)) actions.push('cancel');
  return { actions, approvalBlock };
}
/** PO-R03: điều kiện gửi duyệt, dùng chung cho thao tác đơn lẻ và hàng loạt. */
function submitProblem(
  o: Stored,
): 'PO_NO_EXPECTED_DATE' | 'PO_DATE_PAST' | 'PO_MISSING_PRODUCT' | null {
  if (!o.expectedDate) return 'PO_NO_EXPECTED_DATE';
  if (o.expectedDate < today()) return 'PO_DATE_PAST';
  if (o.lines.some((l) => !productsDb.some((p) => p.sku === l.sku))) return 'PO_MISSING_PRODUCT';
  return null;
}
const computeLimit = (c: bigint) => `${c / 100n}.${String(c % 100n).padStart(2, '0')}`;

/** Tên và đơn vị tra lúc đọc; tiền luôn tính lại từ dòng (PO-R10). */
function view(o: Stored): PurchaseOrder {
  const t = computeTotals(o.lines);
  return {
    ...o,
    currency: CURRENCY,
    subtotal: t.subtotal,
    taxTotal: t.taxTotal,
    total: t.total,
    lines: o.lines.map((l, i) => {
      const p = productsDb.find((x) => x.sku === l.sku);
      return { ...l, productName: p?.name ?? null, unit: p?.unit ?? null, ...t.lines[i]! };
    }),
    ...access(o, currentAccount(), t.totalCents),
  };
}

/** Kiểm tra phía server: không tin client (trust boundary). */
export function validatePo(input: unknown) {
  const errors: Record<string, string> = {};
  const v = (input ?? {}) as Partial<PurchaseOrderInput>;
  if (typeof v.supplier !== 'string' || !v.supplier.trim())
    errors.supplier = 'Vui lòng nhập nhà cung cấp.';
  else if (v.supplier.length > 200) errors.supplier = 'Tối đa 200 ký tự.';
  if (v.expectedDate != null && !isRealDate(String(v.expectedDate)))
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
      if (typeof l?.unitPrice !== 'string' || !PRICE_RE.test(l.unitPrice))
        errors[`lines.${i}.unitPrice`] = 'Đơn giá là số ≥ 0, tối đa 3 chữ số thập phân.';
      if (!(TAX_RATES as readonly number[]).includes(l?.taxRate))
        errors[`lines.${i}.taxRate`] = 'Thuế suất không hợp lệ.';
    });
  }
  return errors;
}

const clean = (v: PurchaseOrderInput) => ({
  supplier: v.supplier.trim(),
  expectedDate: v.expectedDate ?? null,
  note: v.note?.trim() || null,
  lines: v.lines.map((l) => ({
    sku: l.sku,
    quantity: l.quantity,
    unitPrice: l.unitPrice,
    taxRate: l.taxRate,
  })),
});

export const purchaseOrdersHandlers = [
  // U3 (UX-05c): đối chiếu đơn tạo mới sau khi chưa rõ kết quả, theo khóa idempotency của lần tạo.
  http.get('*/api/purchase-orders/by-ref/:ref', async ({ request, params }) => {
    const sim = await guard(request, 'purchase-orders.read');
    if (sim) return sim;
    const o = db.find((x) => x.id === created.get(String(params.ref)));
    return o ? respond(request, view(o)) : fail(request, 404, 'NOT_FOUND');
  }),

  http.get('*/api/purchase-orders/:id', async ({ request, params }) => {
    const sim = await guard(request, 'purchase-orders.read');
    if (sim) return sim;
    const o = db.find((x) => x.id === params.id);
    return o ? respond(request, view(o)) : fail(request, 404, 'NOT_FOUND');
  }),

  http.get('*/api/purchase-orders', async ({ request }) => {
    const sim = await guard(request, 'purchase-orders.read');
    if (sim) return sim;
    const q = new URL(request.url).searchParams;
    const search = (q.get('search') ?? '').trim().toLowerCase();
    const status = q.get('status');
    const pageSize = Math.min(100, Math.max(1, Number(q.get('pageSize')) || 25));
    const page = Math.max(1, Number(q.get('page')) || 1);
    const [key = 'createdAt', dir = 'desc'] = (q.get('sort') ?? 'createdAt:desc')
      .split(',')[0]!
      .split(':');
    const views = db
      .filter((o) => !status || o.status === status)
      .filter((o) => !search || [o.code, o.supplier].some((s) => s.toLowerCase().includes(search)))
      .map(view);
    const val = (o: PurchaseOrder): string | number | null =>
      key === 'total'
        ? Number(o.total)
        : key === 'code' || key === 'supplier' || key === 'expectedDate' || key === 'status'
          ? o[key]
          : o.createdAt;
    const rows = views.sort((a, b) => {
      const x = val(a);
      const y = val(b);
      if (x === y) return a.id < b.id ? -1 : 1;
      if (x === null) return 1; // null xếp cuối
      if (y === null) return -1;
      const c =
        key === 'total'
          ? cmpDecimal(a.total, b.total)
          : key === 'createdAt' || !['code', 'supplier', 'expectedDate', 'status'].includes(key)
            ? cmpTime(a.createdAt, b.createdAt)
            : x < y
              ? -1
              : 1;
      return (c || (a.id < b.id ? -1 : 1)) * (dir === 'desc' ? -1 : 1);
    });
    return respond(request, {
      rows: rows.slice((page - 1) * pageSize, page * pageSize),
      pageInfo: { page, pageSize, totalCount: rows.length },
    });
  }),

  http.post('*/api/purchase-orders', async ({ request }) => {
    const sim = await guard(request, 'purchase-orders.create');
    if (sim) return sim;
    const input = (await request.json()) as PurchaseOrderInput;
    const key = request.headers.get('Idempotency-Key');
    const dup = key ? db.find((x) => x.id === created.get(key)) : undefined;
    if (dup) return respond(request, view(dup), { status: 200 });
    const errors = validatePo(input);
    if (Object.keys(errors).length) return fail(request, 422, 'VALIDATION', errors);
    const n = Math.max(0, ...db.map((o) => Number(o.id.slice(2)))) + 1;
    const now = new Date().toISOString();
    const me = currentAccount()!;
    const o: Stored = {
      ...clean(input),
      id: `po${n}`,
      code: code(n),
      status: 'draft',
      rejectionReason: null,
      cancelReason: null,
      createdById: me.id,
      editorIds: [me.id],
      createdBy: me.name,
      createdAt: now,
      updatedAt: now,
      version: '1',
      submittedAt: null,
      decidedBy: null,
      decidedAt: null,
    };
    db.push(o);
    if (key) created.set(key, o.id);
    record('create', 'purchaseOrders', o.code);
    await maybeNoReply();
    return respond(request, view(o), { status: 201 });
  }),

  // PO-R02: sửa khi Nháp/Bị từ chối; lưu đơn bị từ chối đưa về Nháp.
  http.patch('*/api/purchase-orders/:id', async ({ request, params }) => {
    const sim = await guard(request, 'purchase-orders.update');
    if (sim) return sim;
    const o = db.find((x) => x.id === params.id);
    if (!o) return fail(request, 404, 'NOT_FOUND');
    if (!EDITABLE.includes(o.status)) return fail(request, 409, 'PO_NOT_EDITABLE');
    // U1: lệch hoặc thiếu version → 412.
    if (request.headers.get('If-Match') !== o.version) return fail(request, 412, 'CONFLICT');
    const input = (await request.json()) as PurchaseOrderInput;
    const errors = validatePo(input);
    if (Object.keys(errors).length) return fail(request, 422, 'VALIDATION', errors);
    const me = currentAccount()!;
    Object.assign(o, clean(input), {
      status: 'draft',
      rejectionReason: null,
      submittedAt: null,
      decidedBy: null,
      decidedAt: null,
      editorIds: o.editorIds.includes(me.id) ? o.editorIds : [...o.editorIds, me.id],
      version: String(Number(o.version) + 1),
      updatedAt: new Date().toISOString(),
    });
    record('update', 'purchaseOrders', o.code);
    await maybeNoReply();
    return respond(request, view(o));
  }),

  // DG-14: gửi duyệt/duyệt/hủy nhiều đơn; mỗi đơn qua đúng `access()` của thao tác đơn lẻ (PO-R01, R04–R06, R12).
  http.post('*/api/purchase-orders/bulk', async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as { action?: string; ids?: string[] };
    const sim = await guard(
      request,
      `purchase-orders.${body.action === 'approve' ? 'approve' : 'update'}`,
    );
    if (sim) return sim;
    const action = body.action;
    if (
      (action !== 'submit' && action !== 'approve' && action !== 'cancel') ||
      !Array.isArray(body.ids)
    )
      return fail(request, 400, 'BAD_REQUEST');
    const me = currentAccount()!;
    const now = new Date().toISOString();
    const results = body.ids.map((id) => {
      const o = db.find((x) => x.id === id);
      if (!o) return { id, ok: false, code: 'NOT_FOUND' };
      const label = `${o.code} ${o.supplier}`;
      const { actions, approvalBlock } = access(o, me, computeTotals(o.lines).totalCents);
      if (!actions.includes(action)) {
        const code =
          action === 'approve' && approvalBlock?.reason === 'own'
            ? 'PO_OWN_ORDER'
            : action === 'approve' && approvalBlock?.reason === 'limit'
              ? 'PO_OVER_LIMIT'
              : 'PO_INVALID_TRANSITION';
        return { id, ok: false, code, label };
      }
      if (action === 'submit') {
        const problem = submitProblem(o);
        if (problem) return { id, ok: false, code: problem, label };
        Object.assign(o, { status: 'submitted', submittedAt: now });
        if (!o.editorIds.includes(me.id)) o.editorIds.push(me.id);
      } else if (action === 'approve')
        Object.assign(o, { status: 'approved', decidedBy: me.name, decidedAt: now });
      else Object.assign(o, { status: 'cancelled', cancelReason: null });
      o.updatedAt = now;
      o.version = String(Number(o.version) + 1);
      record(action, 'purchaseOrders', o.code);
      return { id, ok: true, label };
    });
    await maybeNoReply();
    return respond(request, { results });
  }),

  http.post('*/api/purchase-orders/:id/transition', async ({ request, params }) => {
    const body = (await request.json().catch(() => ({}))) as Partial<TransitionInput>;
    const perm = body.action === 'approve' || body.action === 'reject' ? 'approve' : 'update';
    // P2: guard trước khi kiểm body (thiếu quyền là 403, không phải 422).
    const sim = await guard(request, `purchase-orders.${perm}`);
    if (sim) return sim;
    if (!TRANSITIONS.includes(body.action as TransitionAction))
      return fail(request, 422, 'VALIDATION', { action: 'Thao tác không hợp lệ.' });
    const o = db.find((x) => x.id === params.id);
    if (!o) return fail(request, 404, 'NOT_FOUND');
    // PO-R11: đơn đã đổi trạng thái so với lúc người dùng xem → không ghi đè.
    if (body.expectedStatus !== o.status) return fail(request, 409, 'PO_STATUS_CHANGED');
    const me = currentAccount()!;
    const { actions, approvalBlock } = access(o, me, computeTotals(o.lines).totalCents);
    const action = body.action;
    if (!action || !actions.includes(action)) {
      if (approvalBlock?.reason === 'own') return fail(request, 403, 'PO_OWN_ORDER');
      if (approvalBlock?.reason === 'limit') return fail(request, 403, 'PO_OVER_LIMIT');
      return fail(request, 409, 'PO_INVALID_TRANSITION');
    }
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    if (reason.length > REASON_MAX)
      return fail(request, 422, 'VALIDATION', { reason: `Tối đa ${REASON_MAX} ký tự.` });
    const now = new Date().toISOString();
    if (action === 'submit') {
      const problem = submitProblem(o);
      if (problem === 'PO_NO_EXPECTED_DATE')
        return fail(request, 422, 'VALIDATION', {
          expectedDate: 'Cần ngày giao dự kiến trước khi gửi duyệt.',
        });
      if (problem === 'PO_DATE_PAST')
        return fail(request, 422, 'VALIDATION', { expectedDate: 'Ngày giao dự kiến đã qua.' });
      if (problem) return fail(request, 422, problem);
      Object.assign(o, { status: 'submitted', submittedAt: now });
      // P2 (chờ xác nhận): người gửi duyệt cũng bị tính vào tách nhiệm vụ, không tự duyệt đơn mình gửi.
      if (!o.editorIds.includes(me.id)) o.editorIds.push(me.id);
    } else if (action === 'approve') {
      Object.assign(o, { status: 'approved', decidedBy: me.name, decidedAt: now });
    } else if (action === 'reject') {
      if (!reason)
        return fail(request, 422, 'VALIDATION', { reason: 'Vui lòng nhập lý do từ chối.' });
      Object.assign(o, {
        status: 'rejected',
        rejectionReason: reason,
        decidedBy: me.name,
        decidedAt: now,
      });
    } else {
      Object.assign(o, { status: 'cancelled', cancelReason: reason || null });
    }
    o.updatedAt = now;
    o.version = String(Number(o.version) + 1);
    record(action, 'purchaseOrders', o.code); // PO-R12
    await maybeNoReply();
    return respond(request, view(o));
  }),
];
