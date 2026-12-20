import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from 'vitest';
import { delay, http, HttpResponse } from 'msw';
import { api, apiConfig, ApiError, setDefaultTimeoutMs } from '@/foundation/platform/api';
import type { NotificationPage as NotifPage } from '@/modules/notifications';
import { usersService, type UserInput } from '@/modules/users';
import { requestPasswordReset } from '@/adapters/cookie-auth';
import { mockSession } from './handlers/common';
import { resetUsers } from './handlers/users';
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
  resetPurchaseOrders();
  resetAudit();
  resetSimulation();
  mockSession.set('a1');
  setDefaultTimeoutMs(10_000);
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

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

// ---- Bước 38 (phần Nháp): Đơn mua hàng ----
test('đơn mua hàng: tạo nháp cấp mã có số 0 đầu, tra tên sản phẩm từ SKU, ghi nhật ký', async () => {
  const o = await api.post<{
    id: string;
    code: string;
    status: string;
    lines: { productName: string | null }[];
  }>('/purchase-orders', {
    supplier: 'NCC',
    expectedDate: null,
    note: null,
    lines: [{ sku: '00000014', quantity: 2 }],
  });
  expect(o.code).toMatch(/^PO-0+\d+$/);
  expect(o.status).toBe('draft');
  expect(o.lines[0]!.productName).not.toBeNull();
  const { rows } = await api.get<{ rows: { resourceRef: string }[] }>('/audit', {
    query: { resourceType: 'purchaseOrders', resourceRef: o.code },
  });
  expect(rows).toHaveLength(1);
});

test('đơn mua hàng: server từ chối SKU không tồn tại, SKU trùng, số lượng không nguyên, đơn rỗng', async () => {
  const bad = (lines: unknown[]) =>
    api.post('/purchase-orders', { supplier: 'NCC', expectedDate: null, note: null, lines });
  await expect(bad([])).rejects.toMatchObject({ fieldErrors: { lines: expect.any(String) } });
  await expect(bad([{ sku: '99999999', quantity: 1 }])).rejects.toMatchObject({
    fieldErrors: { 'lines.0.sku': expect.any(String) },
  });
  await expect(
    bad([
      { sku: '00000014', quantity: 1 },
      { sku: '00000014', quantity: 1 },
    ]),
  ).rejects.toMatchObject({ fieldErrors: { 'lines.1.sku': expect.any(String) } });
  await expect(bad([{ sku: '00000014', quantity: 1.5 }])).rejects.toMatchObject({
    fieldErrors: { 'lines.0.quantity': expect.any(String) },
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
