import { delay, http } from 'msw';
import type { User, UserInput } from '@/modules/users';
import { rolesDb } from './rolesDb';
import { buildUsers, DEPTS } from '../fixtures/users';
import { changeOf, record } from './auditLog';
import { fail, guard, maybeNoReply, respond } from './common';

let db: User[] = buildUsers();
export const resetUsers = () => (db = buildUsers());
/** Đọc kho hiện tại (db bị thay khi reset nên không export trực tiếp). */
export const usersDb = () => db;
export const userCountByRole = (role: string) => db.filter((u) => u.role === role).length;
export const userStats = () => ({
  total: db.length,
  locked: db.filter((u) => u.status === 'locked').length,
});

// Fixture rải ngày tạo cả năm 2026; số liệu "đã xảy ra" chỉ tính bản ghi tạo trước hiện tại.
const createdBy = (now: Date) => db.filter((u) => Date.parse(u.createdAt) <= now.getTime());

/** 12 tháng gần nhất tính tới tháng hiện tại; đếm theo tháng (YYYY-MM) của createdAt. */
export function usersByMonth(now = new Date()): { month: string; count: number }[] {
  const past = createdBy(now);
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  return months.map((month) => ({
    month,
    count: past.filter((u) => u.createdAt.startsWith(month)).length,
  }));
}

export const newestUsers = (n = 5, now = new Date()) =>
  createdBy(now)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))
    .slice(0, n)
    .map((u) => ({ id: u.id, name: u.name, createdAt: u.createdAt }));

function validate(input: Partial<UserInput>, self?: User): Record<string, string> {
  const e: Record<string, string> = {};
  if (input.name !== undefined && !input.name.trim()) e.name = 'Vui lòng nhập họ tên.';
  if (input.email !== undefined && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.email)) {
    e.email = 'Email không đúng định dạng.';
  }
  if (input.code !== undefined) {
    if (!/^\d{4,12}$/.test(input.code)) e.code = 'Mã gồm 4–12 chữ số.';
    else if (db.some((u) => u.code === input.code && u.id !== self?.id)) e.code = 'Mã đã tồn tại.';
  }
  if (input.creditLimit != null && !/^\d+(\.\d{1,3})?$/.test(input.creditLimit))
    e.creditLimit = 'Hạn mức không đúng định dạng.';
  if (input.role !== undefined && !rolesDb.some((r) => r.id === input.role))
    e.role = 'Vai trò không hợp lệ.';
  return e;
}

const SORTABLE = [
  'id',
  'code',
  'name',
  'email',
  'role',
  'status',
  'department',
  'creditLimit',
  'createdAt',
] as const;
type SortKey = (typeof SORTABLE)[number];

/** So sánh trên giá trị raw; null xếp cuối; decimal so như số. */
function cmp(a: User, b: User, key: SortKey) {
  const x = a[key];
  const y = b[key];
  if (x === null && y === null) return 0;
  if (x === null) return 1;
  if (y === null) return -1;
  if (key === 'creditLimit') return Number(x) - Number(y);
  if (key === 'id') return Number(a.id.slice(1)) - Number(b.id.slice(1)); // id số, không so chuỗi
  return x < y ? -1 : x > y ? 1 : 0;
}

export const usersHandlers = [
  http.get('*/api/departments', async ({ request }) => {
    const sim = await guard(request, 'users.read');
    if (sim) return sim;
    return respond(request, { items: DEPTS });
  }),

  http.get('*/api/users', async ({ request }) => {
    const sim = await guard(request, 'users.read');
    if (sim) return sim;
    const q = new URL(request.url).searchParams;
    // Kiểm race (REL-01, AC-04): tìm kiếm chứa `~slow` trả muộn 1,5 giây.
    if (q.get('search')?.includes('~slow')) await delay(1500);
    const search = (q.get('search') ?? '').trim().toLowerCase();
    const pageSize = Math.min(100, Math.max(1, Number(q.get('pageSize')) || 25));
    const page = Math.max(1, Number(q.get('page')) || 1);
    let rows = db.filter(
      (u) =>
        (!q.get('role') || u.role === q.get('role')) &&
        (!q.get('status') || u.status === q.get('status')) &&
        (!search || [u.name, u.email, u.code].some((v) => v.toLowerCase().includes(search))),
    );
    const sorts = (q.get('sort') ?? 'id:asc')
      .split(',')
      .map((s) => s.split(':') as [string, string?])
      .filter((s): s is [SortKey, string?] => (SORTABLE as readonly string[]).includes(s[0]));
    rows = [...rows].sort((a, b) => {
      for (const [key, dir] of sorts) {
        const c = cmp(a, b, key);
        if (c) return dir === 'desc' ? -c : c;
      }
      return Number(a.id.slice(1)) - Number(b.id.slice(1)); // tie-breaker ổn định
    });
    return respond(request, {
      rows: rows.slice((page - 1) * pageSize, page * pageSize),
      pageInfo: { page, pageSize, totalCount: rows.length },
    });
  }),

  // DG-14: backend kiểm tra lại quyền và eligibility, trả kết quả từng bản ghi.
  http.post('*/api/users/bulk', async ({ request }) => {
    const body = (await request.json()) as { action?: string; ids?: string[] };
    if ((body.action !== 'lock' && body.action !== 'delete') || !Array.isArray(body.ids)) {
      return fail(request, 400, 'BAD_REQUEST');
    }
    const sim = await guard(request, body.action === 'lock' ? 'users.lock' : 'users.delete');
    if (sim) return sim;
    const results = body.ids.map((id) => {
      const u = db.find((x) => x.id === id);
      if (!u) return { id, ok: false, code: 'NOT_FOUND' as const };
      if (body.action === 'lock') {
        if (u.status === 'locked') return { id, ok: false, code: 'ALREADY_LOCKED' as const };
        Object.assign(u, {
          status: 'locked',
          version: String(Number(u.version) + 1),
          updatedAt: new Date().toISOString(),
        });
        record('lock', 'users', u.code);
      } else {
        record('delete', 'users', u.code);
        db.splice(db.indexOf(u), 1);
      }
      return { id, ok: true };
    });
    await maybeNoReply();
    return respond(request, { results });
  }),

  http.get('*/api/users/:id', async ({ request, params }) => {
    const sim = await guard(request, 'users.read');
    if (sim) return sim;
    const u = db.find((x) => x.id === params.id);
    return u
      ? respond(request, u, { headers: { ETag: u.version } })
      : fail(request, 404, 'NOT_FOUND');
  }),

  http.post('*/api/users', async ({ request }) => {
    const sim = await guard(request, 'users.create');
    if (sim) return sim;
    const input = (await request.json()) as UserInput;
    const errors = validate(input);
    // Tạo mới: các field bắt buộc phải có mặt (validate chỉ kiểm field được gửi)
    for (const k of ['code', 'name', 'email', 'role'] as const) {
      if (input[k] === undefined && !errors[k]) errors[k] = 'Trường này là bắt buộc.';
    }
    if (Object.keys(errors).length) return fail(request, 422, 'VALIDATION', errors);
    const now = new Date().toISOString();
    const id = `u${Math.max(0, ...db.map((u) => Number(u.id.slice(1)))) + 1}`;
    const user: User = { ...input, id, createdAt: now, updatedAt: now, version: '1' };
    db.push(user);
    record('create', 'users', user.code);
    await maybeNoReply();
    return respond(request, user, { status: 201 });
  }),

  http.patch('*/api/users/:id', async ({ request, params }) => {
    const sim = await guard(request, 'users.update');
    if (sim) return sim;
    const u = db.find((x) => x.id === params.id);
    if (!u) return fail(request, 404, 'NOT_FOUND');
    if (request.headers.get('If-Match') !== u.version) return fail(request, 412, 'CONFLICT');
    const patch = (await request.json()) as Partial<UserInput>;
    const errors = validate(patch, u);
    if (Object.keys(errors).length) return fail(request, 422, 'VALIDATION', errors);
    const change = changeOf(u, patch);
    Object.assign(u, patch, {
      version: String(Number(u.version) + 1),
      updatedAt: new Date().toISOString(),
    });
    record('update', 'users', u.code, { change });
    await maybeNoReply();
    return respond(request, u);
  }),

  http.delete('*/api/users/:id', async ({ request, params }) => {
    const sim = await guard(request, 'users.delete');
    if (sim) return sim;
    const i = db.findIndex((x) => x.id === params.id);
    if (i < 0) return fail(request, 404, 'NOT_FOUND');
    record('delete', 'users', db[i]!.code);
    db.splice(i, 1);
    await maybeNoReply();
    return respond(request, null, { status: 204 });
  }),
];
