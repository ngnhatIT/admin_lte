import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from 'vitest';
import { delay, http, HttpResponse } from 'msw';
import { api, apiConfig, ApiError, setDefaultTimeoutMs } from '@/foundation/platform/api';
import type { NotificationPage as NotifPage } from '@/modules/notifications';
import { usersService, type UserInput } from '@/modules/users';
import { requestPasswordReset } from '@/adapters/cookie-auth';
import { mockSession } from './handlers/common';
import { resetUsers, usersDb } from './handlers/users';
import { resetRoles } from './handlers/rolesDb';
import { auditDb } from './handlers/auditLog';
import { resetPurchaseOrders } from './handlers/purchaseOrders';
import { resetAudit } from './handlers/auditLog';
import { server } from './server';
import { resetSimulation, setSimulation } from './simulation';

const valid: UserInput = {
  code: '0000777777',
  name: 'Lê Văn Test',
  email: 'test@eaf-demo.vn',
  role: 'viewer',
  status: 'active',
  department: null,
  creditLimit: '1.500',
  birthDate: null,
};

beforeAll(() => {
  apiConfig.baseUrl = 'http://localhost/api';
  server.listen({ onUnhandledFrame: 'error' });
});
beforeEach(() => {
  resetUsers();
  resetRoles();
  localStorage.removeItem('eaf.mock.revoked');
  resetPurchaseOrders();
  resetAudit();
  resetSimulation();
  mockSession.set('a1');
  setDefaultTimeoutMs(10_000);
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** Đợt 2 (U1): version hiện tại để gửi If-Match. */
const verOf = async (path: string) => (await api.get<{ version: string }>(path)).version;
const ifMatch = (version: string) => ({ headers: { 'If-Match': version } });

const catchErr = async (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => e as ApiError,
  );

test('fixture: mã số 0 đầu, decimal chuỗi, null, tên dài VI/JA giữ nguyên', async () => {
  const { rows } = await usersService.list({});
  expect(rows[0]).toMatchObject({ code: '0000021813', creditLimit: '128.450', department: null });
  expect(rows[1]!.name.length).toBeGreaterThan(80);
  expect(rows[2]!.name).toContain('山田');
});

test('phân trang, sort, search chạy trên toàn query', async () => {
  const p1 = await usersService.list({ pageSize: 25 });
  expect(p1.pageInfo).toEqual({ page: 1, pageSize: 25, totalCount: 1204 });
  const last = await usersService.list({ page: 49 });
  expect(last.rows).toHaveLength(4);
  const desc = await usersService.list({ sort: 'code:desc' });
  expect(desc.rows[0]!.code).toBe('0000021813'); // ca khó lớn nhất theo chuỗi
  expect(desc.rows[1]!.code).toBe('0000001204');
  const found = await usersService.list({ search: '0000021813' });
  expect(found.pageInfo.totalCount).toBe(1);
});

test('gửi X-Correlation-Id và lỗi mang lại đúng mã', async () => {
  let sent = '';
  server.use(
    http.get('*/api/users/:id', ({ request }) => {
      sent = request.headers.get('X-Correlation-Id') ?? '';
      return HttpResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
    }),
  );
  const e = await catchErr(usersService.get('nope'));
  expect(e).toBeInstanceOf(ApiError);
  expect(e).toMatchObject({ category: 'not-found', status: 404, outcome: 'failed' });
  expect(sent).toBeTruthy();
  expect(e!.correlationId).toBe(sent);
});

test('422 ánh xạ lỗi theo field path, outcome failed', async () => {
  const e = await catchErr(usersService.create({ ...valid, email: 'sai', code: '12' }));
  expect(e).toMatchObject({ category: 'validation', status: 422, outcome: 'failed' });
  expect(Object.keys(e!.fieldErrors!)).toEqual(['email', 'code']);
});

test('GET retry có giới hạn; mutation không retry (PC-25)', async () => {
  let gets = 0;
  server.use(
    http.get('*/api/users', () => {
      gets++;
      return gets < 3
        ? new HttpResponse(null, { status: 503 })
        : HttpResponse.json({ rows: [], pageInfo: {} });
    }),
  );
  await usersService.list({});
  expect(gets).toBe(3);

  let posts = 0;
  server.use(http.post('*/api/users', () => (posts++, new HttpResponse(null, { status: 503 }))));
  const e = await catchErr(usersService.create(valid));
  expect(posts).toBe(1);
  expect(e).toMatchObject({ category: 'server', outcome: 'failed' });
});

test('công tắc lỗi HTTP: 409/429/500 qua simulation', async () => {
  for (const [status, category] of [
    [409, 'conflict'],
    [429, 'rate-limit'],
    [500, 'server'],
  ] as const) {
    setSimulation({ error: status });
    const e = await catchErr(usersService.remove('u1'));
    expect(e).toMatchObject({ category, status, outcome: 'failed' });
  }
});

test('timeout sau commit → unknown outcome; bản ghi đã được tạo; không retry', async () => {
  setSimulation({ unknown: true });
  setDefaultTimeoutMs(150);
  const err = await catchErr(
    usersService.create({ ...valid, code: '0000888888', email: 'b@eaf-demo.vn' }),
  );
  expect(err).toMatchObject({ category: 'timeout', outcome: 'unknown' });
  setSimulation({ unknown: false });
  const found = await usersService.list({ search: '0000888888' });
  expect(found.pageInfo.totalCount).toBe(1); // đã commit dù client không biết
}, 30_000);

test('hủy request → aborted', async () => {
  const c = new AbortController();
  server.use(http.get('*/api/users', async () => (await delay('infinite'), HttpResponse.json({}))));
  const p = catchErr(usersService.list({}, c.signal));
  c.abort();
  expect(await p).toMatchObject({ category: 'aborted' });
});

test('PATCH sai version → 412 conflict; đúng version thì tăng version', async () => {
  const bad = await catchErr(usersService.update('u5', { name: 'X' }, '99'));
  expect(bad).toMatchObject({ category: 'conflict', status: 412 });
  const ok = await usersService.update('u5', { name: 'Tên mới' }, '1');
  expect(ok).toMatchObject({ name: 'Tên mới', version: '2' });
});

test('backend enforce: chưa đăng nhập → 401; viewer tạo/xóa → 403; thông tin đăng nhập sai → 401', async () => {
  mockSession.clear();
  expect(await catchErr(usersService.list({}))).toMatchObject({ category: 'auth', status: 401 });
  mockSession.set('a4'); // viewer
  expect((await usersService.list({})).pageInfo.totalCount).toBe(1204);
  expect(await catchErr(usersService.create(valid))).toMatchObject({
    category: 'forbidden',
    status: 403,
  });
  expect(await catchErr(usersService.remove('u5'))).toMatchObject({
    category: 'forbidden',
    status: 403,
  });
  mockSession.clear();
  const res = await fetch('http://localhost/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@eaf-demo.vn', password: 'sai' }),
  });
  expect(res.status).toBe(401);
  expect(mockSession.get()).toBeNull();
});

test('tạo user với body rỗng → 422 báo đủ field bắt buộc', async () => {
  const e = await catchErr(usersService.create({} as UserInput));
  expect(e).toMatchObject({ category: 'validation', status: 422 });
  expect(Object.keys(e!.fieldErrors!).sort()).toEqual(['code', 'email', 'name', 'role']);
});

test('overview V2: 12 tháng gần nhất, 5 người mới nhất, ngừng bán và theo danh mục khớp tổng', async () => {
  const { overviewService } = await import('@/modules/overview');
  const d = await overviewService.get();
  const months = d.users!.byMonth!;
  expect(months).toHaveLength(12);
  const now = new Date();
  const cur = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  expect(months.at(-1)!.month).toBe(cur);
  expect(months.map((m) => m.month)).toEqual([...months.map((m) => m.month)].sort());
  expect(months.reduce((s, m) => s + m.count, 0)).toBeLessThanOrEqual(d.users!.total);
  const newest = d.users!.newest!;
  expect(newest).toHaveLength(5);
  // Fixture có ngày tạo rải cả năm; "mới nhất" không được là ngày trong tương lai.
  for (const u of newest) expect(Date.parse(u.createdAt)).toBeLessThanOrEqual(Date.now());
  expect(newest.map((u) => u.createdAt)).toEqual(
    [...newest.map((u) => u.createdAt)].sort().reverse(),
  );
  expect(d.products!.discontinued).toBe(d.products!.total - d.products!.active);
  expect(d.products!.byCategory!.reduce((s, c) => s + c.count, 0)).toBe(d.products!.total);
});

test('overview V2: Viewer không có hoạt động gần đây', async () => {
  mockSession.set('a4');
  const { overviewService } = await import('@/modules/overview');
  expect((await overviewService.get()).recent).toBeUndefined();
});

test('quên mật khẩu: email có hay không có tài khoản đều trả cùng kết quả (PC-08)', async () => {
  await expect(requestPasswordReset('admin@eaf-demo.vn')).resolves.toBeUndefined();
  await expect(requestPasswordReset('khong-ton-tai@eaf-demo.vn')).resolves.toBeUndefined();
});

// ---- Bước 36: thông báo, tìm kiếm, tra nhãn ----
const clearRead = () =>
  Object.keys(localStorage)
    .filter((k) => k.startsWith('eaf.mock.notifications.'))
    .forEach((k) => localStorage.removeItem(k));

test('thông báo: Administrator có tối đa 5 chưa đọc từ dữ liệu sẵn; Viewer (không audit.read) không có', async () => {
  clearRead();
  const admin = await api.get<NotifPage>('/notifications', { query: { filter: 'unread' } });
  expect(admin.unreadCount).toBeGreaterThan(0);
  expect(admin.unreadCount).toBeLessThanOrEqual(5);
  mockSession.set('a4');
  const viewer = await api.get<NotifPage>('/notifications', { query: { filter: 'all' } });
  expect(viewer.total).toBe(0);
});

test('thông báo: tạo người dùng → Administrator nhận "created" chưa đọc; đánh dấu tất cả → 0', async () => {
  clearRead();
  await usersService.create(valid);
  const p = await api.get<NotifPage>('/notifications', { query: { filter: 'unread' } });
  expect(p.rows[0]).toMatchObject({ kind: 'created', resourceRef: valid.code, read: false });
  await api.post('/notifications/read', { all: true });
  const after = await api.get<NotifPage>('/notifications', { query: { filter: 'unread' } });
  expect(after.unreadCount).toBe(0);
  expect(after.rows).toEqual([]);
});

test('tìm kiếm: không dấu khớp có dấu; chỉ nhóm có quyền đọc (Viewer không có Vai trò)', async () => {
  type R = { groups: { type: string; total: number }[] };
  const admin = await api.get<R>('/search', { query: { q: 'nguyen' } });
  expect(admin.groups.find((g) => g.type === 'users')!.total).toBeGreaterThan(0);
  mockSession.set('a4');
  const viewer = await api.get<R>('/search', { query: { q: 'nguyen' } });
  expect(viewer.groups.map((g) => g.type)).not.toContain('roles');
});

test('tra nhãn: bản ghi đã xóa hoặc loại không có quyền thì không trả', async () => {
  type L = { items: { ref: string; label: string }[] };
  const created = await usersService.create(valid);
  const before = await api.get<L>('/lookup', {
    query: { refs: `users:${created.id},roles:viewer` },
  });
  expect(before.items.map((i) => i.ref)).toEqual([`users:${created.id}`, 'roles:viewer']);
  await usersService.remove(created.id);
  mockSession.set('a4');
  const after = await api.get<L>('/lookup', {
    query: { refs: `users:${created.id},roles:viewer` },
  });
  expect(after.items).toEqual([]);
});

test('tra nhãn đơn mua hàng: trả số đơn khi có purchase-orders.read, Viewer không nhận được', async () => {
  type L = { items: { ref: string; label: string }[] };
  const order = await api.get<{ id: string; code: string }>('/purchase-orders/po1');
  const refs = `purchase-orders:${order.id},purchase-orders:khong-co`;
  const admin = await api.get<L>('/lookup', { query: { refs } });
  expect(admin.items).toEqual([{ ref: `purchase-orders:${order.id}`, label: order.code }]);
  mockSession.set('a4');
  const viewer = await api.get<L>('/lookup', { query: { refs } });
  expect(viewer.items).toEqual([]);
});

// ---- Bước 37: báo cáo, ảnh đại diện, hoạt động của tôi ----
test('báo cáo: kỳ tháng nhóm theo ngày tới hôm nay, quý/năm theo tháng; Manager xem được, Viewer bị 403', async () => {
  const { periodRange } = await import('./handlers/reports');
  const now = new Date(2026, 11, 20, 10);
  expect(periodRange('month', now).keys).toHaveLength(20);
  expect(periodRange('quarter', now).keys).toEqual(['2026-10', '2026-11', '2026-12']);
  expect(periodRange('year', now).keys).toHaveLength(12);
  mockSession.set('a2');
  const r = await api.get<{ productsByCategory: { count: number }[] }>('/reports', {
    query: { period: 'year' },
  });
  expect(r.productsByCategory.reduce((n, b) => n + b.count, 0)).toBe(320);
  mockSession.set('a4');
  await expect(api.get('/reports', { query: { period: 'year' } })).rejects.toMatchObject({
    category: 'forbidden',
  });
});

test('ảnh đại diện: server kiểm chữ ký PNG/JPEG và ≤ 1 MB, không tin MIME khai báo', async () => {
  const { checkAvatar } = await import('./handlers/account');
  const png = `data:image/png;base64,${btoa(String.fromCharCode(0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0))}`;
  expect(checkAvatar(png)).toBe('ok');
  expect(checkAvatar(png.replace('image/png', 'image/jpeg'))).toBe('type'); // khai JPEG nhưng là PNG
  expect(checkAvatar('data:image/gif;base64,R0lGODlh')).toBe('type');
  expect(checkAvatar(`data:image/png;base64,iVBORw${'A'.repeat(1_400_000)}`)).toBe('size');
  await api.post('/account/avatar', { dataUrl: png });
  expect(await api.get('/account/avatar')).toEqual({ url: png });
  await expect(
    api.post('/account/avatar', { dataUrl: 'javascript:alert(1)' }),
  ).rejects.toMatchObject({
    category: 'validation',
  });
  await api.delete('/account/avatar');
  expect(await api.get('/account/avatar')).toEqual({ url: null });
});

test('hoạt động của tôi: chỉ sự kiện của chính mình, không cần audit.read', async () => {
  mockSession.set('a4');
  const { rows } = await api.get<{ rows: { actor: string }[] }>('/account/activity', {
    query: { limit: 50 },
  });
  expect(rows.every((e) => e.actor === 'Lê Chỉ Xem')).toBe(true);
});

// ---- Bước 38: Đơn mua hàng (quy tắc PO-R01…R12) ----
const L = (sku: string, quantity = 1) => ({ sku, quantity, unitPrice: '10.005', taxRate: 10 });
const createPo = (lines = [L('00000014', 3)], expectedDate: string | null = '2099-01-01') =>
  api.post<{
    id: string;
    code: string;
    status: string;
    total: string;
    lines: { productName: string | null; amount: string; tax: string }[];
  }>('/purchase-orders', { supplier: 'NCC', expectedDate, note: null, lines });
type Po = { status: string; actions: string[]; approvalBlock: { reason: string } | null };
const act = (id: string, action: string, expectedStatus: string, reason?: string) =>
  api.post<Po>(`/purchase-orders/${id}/transition`, { action, expectedStatus, reason });

test('đơn mua hàng: tạo nháp cấp mã có số 0 đầu, server tính tiền half-up theo dòng, ghi nhật ký', async () => {
  const o = await createPo();
  expect(o.code).toMatch(/^PO-0+\d+$/);
  expect(o.status).toBe('draft');
  // 10.005 × 3 = 30.015 → 30.02; thuế 10% = 3.002 → 3.00; tổng 33.02
  expect(o.lines[0]).toMatchObject({ amount: '30.02', tax: '3.00' });
  expect(o.total).toBe('33.02');
  expect(o.lines[0]!.productName).not.toBeNull();
  const { rows } = await api.get<{ rows: unknown[] }>('/audit', {
    query: { resourceType: 'purchaseOrders', resourceRef: o.code },
  });
  expect(rows).toHaveLength(1);
});

test('đơn mua hàng: server từ chối SKU không tồn tại, SKU trùng, số lượng không nguyên, đơn giá/thuế sai, đơn rỗng', async () => {
  const bad = (lines: unknown[]) =>
    api.post('/purchase-orders', { supplier: 'NCC', expectedDate: null, note: null, lines });
  await expect(bad([])).rejects.toMatchObject({ fieldErrors: { lines: expect.any(String) } });
  await expect(bad([L('99999999')])).rejects.toMatchObject({
    fieldErrors: { 'lines.0.sku': expect.any(String) },
  });
  await expect(bad([L('00000014'), L('00000014')])).rejects.toMatchObject({
    fieldErrors: { 'lines.1.sku': expect.any(String) },
  });
  await expect(bad([L('00000014', 1.5)])).rejects.toMatchObject({
    fieldErrors: { 'lines.0.quantity': expect.any(String) },
  });
  await expect(bad([{ ...L('00000014'), unitPrice: '1.2345', taxRate: 7 }])).rejects.toMatchObject({
    fieldErrors: { 'lines.0.unitPrice': expect.any(String), 'lines.0.taxRate': expect.any(String) },
  });
});

test('đơn mua hàng: Operator và Viewer không đọc được; dòng trỏ sản phẩm đã xóa trả productName null', async () => {
  const o = await api.get<{ lines: { sku: string; productName: string | null }[] }>(
    '/purchase-orders/po7',
  );
  expect(o.lines.find((l) => l.sku === '99999999')?.productName).toBeNull();
  for (const acct of ['a3', 'a4']) {
    mockSession.set(acct);
    await expect(api.get('/purchase-orders')).rejects.toMatchObject({ category: 'forbidden' });
  }
});

test('PO-R03: gửi duyệt cần ngày giao dự kiến không trước hôm nay', async () => {
  const noDate = await createPo(undefined, null);
  await expect(act(noDate.id, 'submit', 'draft')).rejects.toMatchObject({
    fieldErrors: { expectedDate: expect.any(String) },
  });
  const past = await createPo(undefined, '2000-01-01');
  await expect(act(past.id, 'submit', 'draft')).rejects.toMatchObject({
    fieldErrors: { expectedDate: expect.any(String) },
  });
  expect((await act((await createPo()).id, 'submit', 'draft')).status).toBe('submitted');
});

test('PO-R05: người lập không tự duyệt; người khác duyệt được và đơn thành chỉ đọc', async () => {
  const o = await createPo(); // a1 lập
  await act(o.id, 'submit', 'draft');
  const mine = await api.get<Po>(`/purchase-orders/${o.id}`);
  expect(mine.approvalBlock).toEqual({ reason: 'own' });
  expect(mine.actions).not.toContain('approve');
  await expect(act(o.id, 'approve', 'submitted')).rejects.toMatchObject({ code: 'PO_OWN_ORDER' });
  mockSession.set('a2');
  const approved = await act(o.id, 'approve', 'submitted');
  expect(approved.status).toBe('approved');
  expect(approved.actions).toEqual([]);
  await expect(api.patch(`/purchase-orders/${o.id}`, {})).rejects.toMatchObject({
    code: 'PO_NOT_EDITABLE',
  });
});

test('PO-R06: Manager vượt hạn mức 10.000 USD không duyệt được nhưng từ chối được; Admin không giới hạn', async () => {
  mockSession.set('a2');
  const po3 = await api.get<Po & { total: string }>('/purchase-orders/po3');
  expect(Number(po3.total)).toBeGreaterThan(10_000);
  expect(po3.approvalBlock).toMatchObject({ reason: 'limit', limit: '10000.00' });
  expect(po3.actions).toContain('reject');
  await expect(act('po3', 'approve', 'submitted')).rejects.toMatchObject({ code: 'PO_OVER_LIMIT' });
  // Admin không giới hạn: đơn lớn do Manager lập (po3 do Admin lập nên Admin vướng tách nhiệm vụ)
  const big = await createPo([{ sku: '00000014', quantity: 1000, unitPrice: '50', taxRate: 0 }]);
  await act(big.id, 'submit', 'draft');
  mockSession.set('a1');
  expect((await act(big.id, 'approve', 'submitted')).status).toBe('approved');
});

test('PO-R07, R02, R11: từ chối bắt buộc lý do; sửa đơn bị từ chối đưa về Nháp; trạng thái lệch → 409', async () => {
  mockSession.set('a2');
  const o = await createPo();
  await act(o.id, 'submit', 'draft');
  mockSession.set('a1');
  await expect(act(o.id, 'reject', 'submitted', '   ')).rejects.toMatchObject({
    fieldErrors: { reason: expect.any(String) },
  });
  await expect(act(o.id, 'approve', 'draft')).rejects.toMatchObject({ code: 'PO_STATUS_CHANGED' });
  const rejected = await act(o.id, 'reject', 'submitted', 'Sai giá');
  expect(rejected).toMatchObject({ status: 'rejected', rejectionReason: 'Sai giá' });
  mockSession.set('a2');
  const edited = await api.patch<Po & { rejectionReason: string | null }>(
    `/purchase-orders/${o.id}`,
    {
      supplier: 'NCC 2',
      expectedDate: '2099-01-01',
      note: null,
      lines: [L('00000014', 2)],
    },
    ifMatch(await verOf(`/purchase-orders/${o.id}`)),
  );
  expect(edited).toMatchObject({ status: 'draft', rejectionReason: null });
  const cancelled = await act(o.id, 'cancel', 'draft');
  expect(cancelled).toMatchObject({ status: 'cancelled', actions: [] });
});

test('PO-R05 + biên tin cậy: người sửa đơn không duyệt được; endpoint chỉ nhận 4 thao tác', async () => {
  const o = await createPo(); // a1 lập
  await expect(act(o.id, 'edit', 'draft')).rejects.toMatchObject({
    fieldErrors: { action: expect.any(String) },
  });
  mockSession.set('a2'); // Manager sửa đơn của Admin rồi gửi duyệt
  await api.patch(
    `/purchase-orders/${o.id}`,
    {
      supplier: 'NCC',
      expectedDate: '2099-01-01',
      note: null,
      lines: [L('00000014', 2)],
    },
    ifMatch(await verOf(`/purchase-orders/${o.id}`)),
  );
  await act(o.id, 'submit', 'draft');
  await expect(act(o.id, 'approve', 'submitted')).rejects.toMatchObject({ code: 'PO_OWN_ORDER' });
  mockSession.set('a1'); // Admin cũng đã lập đơn → không ai trong hai người duyệt được
  await expect(act(o.id, 'approve', 'submitted')).rejects.toMatchObject({ code: 'PO_OWN_ORDER' });
});

// ---- Đợt 1 báo cáo rà soát: biên tin cậy của mock (P0-1, P0-2, P0-8, R1, R2) ----
const OP = 'a3'; // Operator: users.create + users.update, không có users.lock/assign-role
const MGR = 'a2'; // Manager: có users.lock, không có users.assign-role
const patchUser = (id: string, body: object, version = '1') =>
  api.patch<UserInputLike>(`/users/${id}`, body, { headers: { 'If-Match': version } });
type UserInputLike = { id: string; version: string; role: string; status: string };

test('P0-1: Operator không đổi được vai trò, kể cả sang vai trò thấp hơn hay chính mình thành Admin', async () => {
  mockSession.set(OP);
  for (const role of ['administrator', 'viewer']) {
    const e = await catchErr(patchUser('u3', { role }));
    expect(e).toMatchObject({ status: 403 });
  }
  expect(usersDb().find((u) => u.id === 'u3')!.role).toBe('operator');
});

test('P0-1: tạo người dùng chỉ gán được vai trò có tập quyền nằm trong quyền người gọi', async () => {
  mockSession.set(OP);
  const asAdmin = await catchErr(usersService.create({ ...valid, role: 'administrator' }));
  expect(asAdmin).toMatchObject({ status: 403, fieldErrors: { role: expect.any(String) } });
  const asViewer = await usersService.create({ ...valid, role: 'viewer' });
  expect(asViewer.role).toBe('viewer');
});

test('P0-1: Quản trị viên (users.assign-role) đổi vai trò được; /roles/options báo grantable theo người gọi', async () => {
  mockSession.set('a1');
  expect((await patchUser('u3', { role: 'manager' })).role).toBe('manager');
  mockSession.set(OP);
  const opts = await api.get<{ items: { id: string; grantable: boolean }[] }>('/roles/options');
  const g = Object.fromEntries(opts.items.map((r) => [r.id, r.grantable]));
  expect(g).toMatchObject({ administrator: false, manager: false, operator: true, viewer: true });
});

test('P0-2: đổi trạng thái (khóa/mở khóa) qua PATCH cần users.lock', async () => {
  mockSession.set(OP);
  const unlock = await catchErr(patchUser('u4', { status: 'active' })); // u4 đang khóa
  expect(unlock).toMatchObject({ status: 403 });
  const lock = await catchErr(patchUser('u3', { status: 'locked' }));
  expect(lock).toMatchObject({ status: 403 });
  expect(usersDb().find((u) => u.id === 'u4')!.status).toBe('locked');
  mockSession.set(MGR);
  expect((await patchUser('u4', { status: 'active' })).status).toBe('active');
  // Manager không có users.assign-role nên vẫn không đổi được vai trò.
  expect(await catchErr(patchUser('u4', { role: 'manager' }, '2'))).toMatchObject({ status: 403 });
});

test('P0-8: PATCH Users chỉ ghi field trong allowlist, kiểm enum và kiểu', async () => {
  const bad = await catchErr(patchUser('u3', { status: 'x' }));
  expect(bad).toMatchObject({ status: 422, fieldErrors: { status: expect.any(String) } });
  const badType = await catchErr(patchUser('u3', { name: 123 }));
  expect(badType).toMatchObject({ status: 422 });
  const badDate = await catchErr(patchUser('u3', { birthDate: '2027-02-31' }));
  expect(badDate).toMatchObject({ status: 422 });
  const ok = await patchUser('u3', {
    id: 'u1',
    version: '999',
    createdAt: '2000-01-01',
    name: 'Tên mới',
  });
  expect(ok).toMatchObject({ id: 'u3', version: '2' });
  expect(usersDb().find((u) => u.id === 'u1')!.version).toBe('1');
  expect(usersDb().find((u) => u.id === 'u3')!.createdAt).not.toBe('2000-01-01');
});

test('P0-8: POST/PATCH Products bỏ field thừa và từ chối status sai', async () => {
  const bad = await catchErr(
    api.patch('/products/p1', { status: 'x' }, ifMatch(await verOf('/products/p1'))),
  );
  expect(bad).toMatchObject({ status: 422 });
  const ok = await api.patch<{ id: string; name: string }>(
    '/products/p1',
    {
      id: 'p999',
      createdAt: '2000-01-01',
      name: 'Tên mới',
    },
    ifMatch(await verOf('/products/p1')),
  );
  expect(ok).toMatchObject({ id: 'p1', name: 'Tên mới' });
  const made = await api.post<{ id: string; createdAt: string }>('/products', {
    id: 'p1',
    createdAt: '2000-01-01',
    sku: '0000987654',
    name: 'Mới',
    category: 'hardware',
    price: '1.000',
    unit: 'cái',
  });
  expect(made.id).not.toBe('p1');
  expect(made.createdAt).not.toBe('2000-01-01');
});

test('R2: không xóa/khóa/hạ vai trò quản trị viên hoạt động cuối cùng; không tự khóa/xóa mình', async () => {
  for (const u of usersDb()) if (u.role === 'administrator' && u.id !== 'u5') u.role = 'viewer';
  expect(usersDb().filter((u) => u.role === 'administrator')).toHaveLength(1);
  expect(await catchErr(api.delete('/users/u5'))).toMatchObject({
    status: 409,
    code: 'LAST_ADMIN',
  });
  expect(await catchErr(patchUser('u5', { status: 'locked' }))).toMatchObject({
    status: 422,
    code: 'LAST_ADMIN',
  });
  expect(await catchErr(patchUser('u5', { role: 'viewer' }))).toMatchObject({
    status: 422,
    code: 'LAST_ADMIN',
  });
  const bulk = await usersService.bulk('lock', ['u5']);
  expect(bulk.results[0]).toMatchObject({ ok: false, code: 'LAST_ADMIN' });
  // Tự bảo vệ: bản ghi của chính người đang đăng nhập (khớp email).
  usersDb().find((u) => u.id === 'u1')!.email = 'admin@eaf-demo.vn';
  expect(await catchErr(api.delete('/users/u1'))).toMatchObject({
    status: 409,
    code: 'SELF_PROTECT',
  });
  expect(await catchErr(patchUser('u1', { status: 'locked' }))).toMatchObject({
    code: 'SELF_PROTECT',
  });
});

test('R1: không thêm vào vai trò quyền mà người sửa không có; nhật ký ghi danh sách quyền thêm/bỏ', async () => {
  const role = await api.post<{ id: string }>('/roles', {
    name: 'Kho',
    description: null,
    permissions: ['overview.read', 'reports.read'],
  });
  // Giả lập server thu hồi audit.read của người sửa (AC-28)
  localStorage.setItem('eaf.mock.revoked', JSON.stringify(['audit.read']));
  const e = await catchErr(
    api.patch(`/roles/${role.id}`, { permissions: ['overview.read', 'audit.read'] }, ifMatch('1')),
  );
  expect(e).toMatchObject({ status: 403, code: 'PERMISSION_NOT_GRANTABLE' });
  const created = await catchErr(
    api.post('/roles', {
      name: 'X',
      description: null,
      permissions: ['overview.read', 'audit.read'],
    }),
  );
  expect(created).toMatchObject({ status: 403 });
  localStorage.removeItem('eaf.mock.revoked');
  await api.patch(
    `/roles/${role.id}`,
    { permissions: ['overview.read', 'users.read'] },
    ifMatch('1'),
  );
  const last = auditDb[auditDb.length - 1]!;
  expect(last.change?.to).toBe('+users.read, -reports.read');
});

// ---- Đợt 2 báo cáo rà soát: version/ETag + If-Match + 412 cho Products, Roles, Đơn mua hàng (U1) ----
test('U1 Products: thiếu hoặc lệch If-Match → 412; đúng thì tăng version', async () => {
  const v = await verOf('/products/p2');
  expect(await catchErr(api.patch('/products/p2', { name: 'A' }))).toMatchObject({ status: 412 });
  expect(await catchErr(api.patch('/products/p2', { name: 'A' }, ifMatch('999')))).toMatchObject({
    status: 412,
  });
  const ok = await api.patch<{ version: string }>('/products/p2', { name: 'A' }, ifMatch(v));
  expect(ok.version).toBe(String(Number(v) + 1));
  // người thứ hai còn giữ version cũ → không ghi đè im lặng
  expect(await catchErr(api.patch('/products/p2', { name: 'B' }, ifMatch(v)))).toMatchObject({
    status: 412,
  });
});

test('U1 Roles: thiếu hoặc lệch If-Match → 412; đúng thì tăng version', async () => {
  const role = await api.post<{ id: string; version: string }>('/roles', {
    name: 'Kho 2',
    description: null,
    permissions: ['overview.read'],
  });
  expect(role.version).toBe('1');
  const body = { description: 'mô tả' };
  expect(await catchErr(api.patch(`/roles/${role.id}`, body))).toMatchObject({ status: 412 });
  const ok = await api.patch<{ version: string }>(`/roles/${role.id}`, body, ifMatch('1'));
  expect(ok.version).toBe('2');
  expect(await catchErr(api.patch(`/roles/${role.id}`, body, ifMatch('1')))).toMatchObject({
    status: 412,
  });
});

test('U1 Đơn mua hàng: lệch If-Match → 412; chuyển trạng thái cũng tăng version; đơn đã khóa vẫn là 409', async () => {
  const o = await createPo();
  const input = {
    supplier: 'NCC',
    expectedDate: '2099-01-01',
    note: null,
    lines: [L('00000014', 2)],
  };
  expect(await catchErr(api.patch(`/purchase-orders/${o.id}`, input))).toMatchObject({
    status: 412,
  });
  const v = await verOf(`/purchase-orders/${o.id}`);
  await act(o.id, 'submit', 'draft'); // người khác gửi duyệt: version tăng
  expect(await verOf(`/purchase-orders/${o.id}`)).toBe(String(Number(v) + 1));
  // đơn đã Chờ duyệt: 409 PO_NOT_EDITABLE (không phải 412), form phải có lối ra riêng
  expect(await catchErr(api.patch(`/purchase-orders/${o.id}`, input, ifMatch(v)))).toMatchObject({
    status: 409,
    code: 'PO_NOT_EDITABLE',
  });
});

// ---- Đợt 4 ----
test('U3: tạo Đơn mua hàng cùng Idempotency-Key không tạo đơn thứ hai; by-ref đối chiếu được', async () => {
  const body = { supplier: 'NCC', expectedDate: null, note: null, lines: [L('00000014')] };
  const h = { headers: { 'Idempotency-Key': 'k-1' } };
  await expect(api.get('/purchase-orders/by-ref/k-1')).rejects.toMatchObject({
    category: 'not-found',
  });
  const a = await api.post<{ id: string }>('/purchase-orders', body, h);
  const b = await api.post<{ id: string }>('/purchase-orders', body, h);
  expect(b.id).toBe(a.id);
  const found = await api.get<{ id: string }>('/purchase-orders/by-ref/k-1');
  expect(found.id).toBe(a.id);
});

test('R5: overview.read là quyền của route "/" (vai trò thiếu quyền không có tab cố định gây 403)', async () => {
  const { overviewManifest } = await import('@/modules/overview/manifest');
  expect(overviewManifest.routes[0]?.permission).toBe('overview.read');
});

test('P2: người gửi duyệt không tự duyệt đơn mình gửi (tách nhiệm vụ gồm người gửi)', async () => {
  const o = await createPo();
  mockSession.set('a2');
  await act(o.id, 'submit', 'draft');
  await expect(act(o.id, 'approve', 'submitted')).rejects.toMatchObject({ code: 'PO_OWN_ORDER' });
});

test('P2: thiếu quyền gửi body sai vẫn nhận 403, không phải 400/422', async () => {
  mockSession.set('a4');
  await expect(api.post('/purchase-orders/po1/transition', { action: 'xx' })).rejects.toMatchObject(
    { status: 403 },
  );
  await expect(api.post('/users/bulk', { action: 'xx' })).rejects.toMatchObject({ status: 403 });
});

test('P2: Báo cáo không trả số đếm nhật ký cho người không có audit.read', async () => {
  mockSession.set('a2'); // Manager: có reports.read, không có audit.read
  const r = await api.get<Record<string, unknown>>('/reports', { query: { period: 'month' } });
  expect(r.actionsByType).toBeUndefined();
  mockSession.set('a1');
  const full = await api.get<Record<string, unknown>>('/reports', { query: { period: 'month' } });
  expect(full.actionsByType).toBeDefined();
});

test('P2: kết quả bulk kèm nhãn mã + tên, không bắt UI hiện ID nội bộ', async () => {
  const { results } = await usersService.bulk('lock', ['u30', 'u999999']);
  expect(results[0]!.label).toMatch(/^\d+ /);
  expect(results[1]).toMatchObject({ ok: false, code: 'NOT_FOUND' });
  expect(results[1]!.label).toBeUndefined();
});

test('P2: tồn kho quá 9 chữ số và ngày giao không tồn tại bị server từ chối', async () => {
  await expect(
    api.patch('/products/p5', { stock: 10 ** 12 }, ifMatch(await verOf('/products/p5'))),
  ).rejects.toMatchObject({ fieldErrors: { stock: expect.any(String) } });
  await expect(
    api.post('/purchase-orders', {
      supplier: 'NCC',
      expectedDate: '2027-02-31',
      note: null,
      lines: [L('00000014')],
    }),
  ).rejects.toMatchObject({ fieldErrors: { expectedDate: expect.any(String) } });
});

test('P2: sort theo createdAt dùng thời điểm, không dùng chuỗi', async () => {
  const asc = await usersService.list({ sort: 'createdAt:asc', pageSize: 100 });
  const t = asc.rows.map((u) => Date.parse(u.createdAt));
  expect(t).toEqual([...t].sort((a, b) => a - b));
});
