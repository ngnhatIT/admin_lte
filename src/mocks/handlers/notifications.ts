// Thông báo của mock: suy từ nhật ký (design §5.5). Trạng thái đã đọc là "dữ liệu server" theo tài khoản,
// lưu localStorage như mockSession để các cửa sổ dùng chung; chỉ chứa id sự kiện.
import { http } from 'msw';
import type { AuditEvent } from '@/modules/audit';
import type { AppNotification, NotificationKind } from '@/modules/notifications';
import type { MockAccount } from '../fixtures/accounts';
import { auditDb, seedLength } from './auditLog';
import { currentAccount, guard, respond } from './common';
import { rolesDb } from './rolesDb';

const KEY = (id: string) => `eaf.mock.notifications.read.${id}`;
const readIds = (a: MockAccount) =>
  new Set<string>(JSON.parse(localStorage.getItem(KEY(a.id)) ?? '[]') as string[]);
const saveRead = (a: MockAccount, s: Set<string>) =>
  localStorage.setItem(KEY(a.id), JSON.stringify([...s]));
/** Sự kiện có sẵn từ fixture chỉ tính 5 cái mới nhất là chưa đọc, để chuông không báo hàng trăm. */
const SEED_UNREAD = 5;

function kindOf(e: AuditEvent, a: MockAccount): NotificationKind | null {
  // (a) Vai trò của chính mình bị sửa (tài khoản mock không gắn với bản ghi Users nên chỉ có ca này).
  const own = rolesDb.find((r) => r.id === a.role)?.name;
  if (e.resourceType === 'roles' && e.action === 'update' && e.resourceRef === own)
    return 'own-role-changed';
  // (b) Người có audit.read: tạo/xóa người dùng hoặc vai trò, thao tác bị từ chối.
  if (!a.permissions.includes('audit.read')) return null;
  if (e.result === 'denied') return 'denied';
  if (e.result !== 'success' || (e.resourceType !== 'users' && e.resourceType !== 'roles'))
    return null;
  return e.action === 'create' ? 'created' : e.action === 'delete' ? 'deleted' : null;
}

export function notificationsFor(a: MockAccount): AppNotification[] {
  const read = readIds(a);
  const rows = auditDb
    .map((e, i) => ({ e, i, kind: kindOf(e, a) }))
    .filter((x): x is typeof x & { kind: NotificationKind } => x.kind !== null)
    .sort((x, y) => y.e.at.localeCompare(x.e.at));
  const seedTop = new Set(
    rows
      .filter((x) => x.i < seedLength)
      .slice(0, SEED_UNREAD)
      .map((x) => x.e.id),
  );
  return rows.map(({ e, i, kind }) => ({
    id: e.id,
    at: e.at,
    kind,
    resourceType: e.resourceType,
    resourceRef: e.resourceRef,
    // Nhật ký chỉ ghi tên vai trò; còn tìm được vai trò theo tên thì trả id để mở thẳng trang chi tiết.
    resourceId:
      e.resourceType === 'roles' ? rolesDb.find((r) => r.name === e.resourceRef)?.id : undefined,
    actor: e.actor,
    read: read.has(e.id) || (i < seedLength && !seedTop.has(e.id)),
  }));
}

export const notificationsHandlers = [
  http.get('*/api/notifications', async ({ request }) => {
    const sim = await guard(request);
    if (sim) return sim;
    const url = new URL(request.url);
    const filter = url.searchParams.get('filter') ?? 'all';
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const size = Math.min(100, Math.max(1, Number(url.searchParams.get('size')) || 25));
    const all = notificationsFor(currentAccount()!);
    const rows = all.filter((n) => filter === 'all' || n.read === (filter === 'read'));
    return respond(request, {
      rows: rows.slice((page - 1) * size, page * size),
      total: rows.length,
      unreadCount: all.filter((n) => !n.read).length,
    });
  }),

  http.post('*/api/notifications/read', async ({ request }) => {
    const sim = await guard(request);
    if (sim) return sim;
    const a = currentAccount()!;
    const body = (await request.json()) as { ids?: string[]; all?: boolean };
    const read = readIds(a);
    const mine = notificationsFor(a);
    // Chỉ đánh dấu được thông báo của chính mình.
    for (const n of mine) if (body.all || body.ids?.includes(n.id)) read.add(n.id);
    saveRead(a, read);
    return respond(request, null, { status: 204 });
  }),
];
