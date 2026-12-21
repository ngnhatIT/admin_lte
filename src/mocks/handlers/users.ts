import { delay, http } from 'msw';
import type { User, UserInput } from '@/modules/users';
import { canGrant, rolesDb } from './rolesDb';
import { buildUsers, DEPTS } from '../fixtures/users';
import { changeOf, record } from './auditLog';
import { currentAccount, fail, guard, maybeNoReply, respond } from './common';
import { cmpDecimal, cmpTime, isRealDate } from './compare';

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
    .sort((a, b) => cmpTime(b.createdAt, a.createdAt))
    .slice(0, n)
    .map((u) => ({ id: u.id, name: u.name, createdAt: u.createdAt }));

/** P0-8: allowlist field ghi được; bỏ id/version/createdAt... do client gửi thừa. */
const WRITABLE = [
  'code',
  'name',
  'email',
  'role',
  'status',
  'department',
  'creditLimit',
  'birthDate',
] as const;
const clean = (body: unknown): Partial<UserInput> => {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  return Object.fromEntries(WRITABLE.filter((k) => b[k] !== undefined).map((k) => [k, b[k]]));
};
const validDate = isRealDate;

function validate(input: Partial<UserInput>, self?: User): Record<string, string> {
  const e: Record<string, string> = {};
  const bad = 'Giá trị không hợp lệ.';
  const v = input as Record<string, unknown>;
  for (const k of ['code', 'name', 'email', 'role', 'status'])
    if (v[k] !== undefined && typeof v[k] !== 'string') e[k] = bad;
  for (const k of ['department', 'creditLimit', 'birthDate'])
    if (v[k] !== undefined && v[k] !== null && typeof v[k] !== 'string') e[k] = bad;
  if (input.status !== undefined && !e.status && !['active', 'locked'].includes(input.status))
    e.status = bad;
  if (typeof input.birthDate === 'string' && !validDate(input.birthDate))
    e.birthDate = 'Ngày sinh không hợp lệ.';
  if (Object.keys(e).length) return e;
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

const callerPerms = () => currentAccount()?.permissions ?? [];
const has = (p: string) => callerPerms().includes(p);
/** Vai trò gán được: tập quyền của vai trò ⊆ quyền người gọi (P0-1). */
export const roleGrantable = (id: string) => {
  const r = rolesDb.find((x) => x.id === id);
  return !!r && canGrant(r.permissions, callerPerms());
};
const isSelf = (u: User) => u.email.toLowerCase() === currentAccount()?.email.toLowerCase();
/** R2: quản trị viên hoạt động cuối cùng. */
const isLastAdmin = (u: User) =>
  u.role === 'administrator' &&
  u.status === 'active' &&
  !db.some((x) => x !== u && x.role === 'administrator' && x.status === 'active');
/** R2: lý do không được khóa/xóa/hạ quyền bản ghi này; null nếu được. */
const protectedReason = (u: User) =>
  isSelf(u) ? ('SELF_PROTECT' as const) : isLastAdmin(u) ? ('LAST_ADMIN' as const) : null;
const PROTECT_MSG = {
  SELF_PROTECT: 'Không thể tự khóa, xóa hoặc đổi vai trò của chính mình.',
  LAST_ADMIN: 'Không thể thao tác với quản trị viên cuối cùng.',
};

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
  if (key === 'creditLimit') return cmpDecimal(String(x), String(y));
  if (key === 'createdAt') return cmpTime(String(x), String(y));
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
    const body = (await request.json().catch(() => ({}))) as { action?: string; ids?: string[] };
    // P2: guard trước khi kiểm body để thiếu quyền là 403, không lộ 400 cho người không được phép.
    const sim = await guard(request, body.action === 'delete' ? 'users.delete' : 'users.lock');
    if (sim) return sim;
    if ((body.action !== 'lock' && body.action !== 'delete') || !Array.isArray(body.ids)) {
      return fail(request, 400, 'BAD_REQUEST');
    }
    // P2 (UX-12): kèm nhãn người đọc được (mã + tên) để UI không phải hiện ID nội bộ.
    const labelOf = (id: string) => {
      const x = db.find((y) => y.id === id);
      return x ? `${x.code} ${x.name}` : undefined;
    };
    const labels = body.ids.map(labelOf);
    const raw = body.ids.map((id) => {
      const u = db.find((x) => x.id === id);
      if (!u) return { id, ok: false, code: 'NOT_FOUND' as const };
      const blocked = protectedReason(u);
      if (blocked) return { id, ok: false, code: blocked };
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
    const results = raw.map((r, i) => ({ ...r, label: labels[i] }));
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
    const input = clean(await request.json().catch(() => null)) as UserInput;
    const errors = validate(input);
    // Tạo mới: các field bắt buộc phải có mặt (validate chỉ kiểm field được gửi)
    for (const k of ['code', 'name', 'email', 'role'] as const) {
      if (input[k] === undefined && !errors[k]) errors[k] = 'Trường này là bắt buộc.';
    }
    if (Object.keys(errors).length) return fail(request, 422, 'VALIDATION', errors);
    if (!roleGrantable(input.role))
      return fail(request, 403, 'ROLE_NOT_GRANTABLE', { role: 'Bạn không được gán vai trò này.' });
    if (input.status !== undefined && input.status !== 'active' && !has('users.lock'))
      return fail(request, 403, 'FORBIDDEN', { status: 'Bạn không có quyền khóa người dùng.' });
    const now = new Date().toISOString();
    const id = `u${Math.max(0, ...db.map((u) => Number(u.id.slice(1)))) + 1}`;
    const user: User = {
      ...input,
      status: input.status ?? 'active',
      department: input.department ?? null,
      creditLimit: input.creditLimit ?? null,
      birthDate: input.birthDate ?? null,
      id,
      createdAt: now,
      updatedAt: now,
      version: '1',
    };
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
    const patch = clean(await request.json().catch(() => null));
    const errors = validate(patch, u);
    if (Object.keys(errors).length) return fail(request, 422, 'VALIDATION', errors);
    // P0-2: đổi trạng thái cần users.lock; không tự khóa mình hay khóa quản trị viên cuối.
    if (patch.status !== undefined && patch.status !== u.status) {
      if (!has('users.lock'))
        return fail(request, 403, 'FORBIDDEN', { status: 'Bạn không có quyền khóa/mở khóa.' });
      const why = patch.status === 'locked' ? protectedReason(u) : null;
      if (why) return fail(request, 422, why, { status: PROTECT_MSG[why] });
    }
    // P0-1: đổi vai trò cần users.assign-role; cả vai trò cũ và mới phải nằm trong quyền người gọi.
    if (patch.role !== undefined && patch.role !== u.role) {
      if (!has('users.assign-role') || !roleGrantable(patch.role) || !roleGrantable(u.role))
        return fail(request, 403, 'ROLE_NOT_GRANTABLE', {
          role: 'Bạn không được đổi sang/từ vai trò này.',
        });
      const why = protectedReason(u);
      if (why) return fail(request, 422, why, { role: PROTECT_MSG[why] });
    }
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
    const why = protectedReason(db[i]!);
    if (why) return fail(request, 409, why);
    record('delete', 'users', db[i]!.code);
    db.splice(i, 1);
    await maybeNoReply();
    return respond(request, null, { status: 204 });
  }),
];
