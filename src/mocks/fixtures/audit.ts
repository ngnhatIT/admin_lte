// Fixture Audit: 240 sự kiện xác định, mới nhất trước. Viewer chỉ đăng nhập/đăng xuất hoặc bị từ chối khi thử ghi.
import type { AuditAction, AuditEvent } from '@/modules/audit';

export const AUDIT_COUNT = 240;
const ACTORS = ['Quản trị viên', 'Trần Quản Lý', '山田 太郎', 'Lê Chỉ Xem'];
const CHANGES = [
  { field: 'role', from: 'Chỉ xem', to: 'Vận hành' },
  { field: 'department', from: 'Kho vận', to: 'Kinh doanh' },
  { field: 'creditLimit', from: '26.074', to: '30.000' },
  { field: 'status', from: 'Hoạt động', to: 'Đã khóa' },
  { field: 'price', from: '128.450', to: '119.900' },
  { field: 'stock', from: '12', to: '48' },
];
const pad = (n: number, w: number) => String(n).padStart(w, '0');
const BASE = Date.parse('2026-12-19T09:00:00+07:00');

function make(n: number): AuditEvent {
  const actor = ACTORS[n % ACTORS.length]!;
  const viewer = n % ACTORS.length === 3;
  const writes: AuditAction[] = ['update', 'update', 'create', 'lock', 'delete', 'update'];
  const action: AuditAction = viewer
    ? (n >> 2) % 2
      ? 'sign-in'
      : 'update'
    : n % 7 === 0
      ? 'sign-in'
      : n % 7 === 1
        ? 'sign-out'
        : writes[n % writes.length]!;
  const session = action === 'sign-in' || action === 'sign-out';
  const productAction = !session && action !== 'lock' && action !== 'delete' && n % 3 === 0;
  const resourceType = session ? 'session' : productAction ? 'products' : 'users';
  const result = viewer && !session ? 'denied' : n % 17 === 0 && !session ? 'failed' : 'success';
  const change =
    action === 'update' && result === 'success'
      ? CHANGES.filter((c) =>
          resourceType === 'products'
            ? c.field === 'price' || c.field === 'stock'
            : c.field !== 'price' && c.field !== 'stock',
        )[(n % 4) % (resourceType === 'products' ? 2 : 4)]!
      : null;
  return {
    id: `e${n}`,
    at: new Date(BASE - n * 37 * 60_000).toISOString().replace('Z', '+00:00'),
    actor,
    action,
    resourceType,
    resourceRef: session ? null : pad(((n * 13) % 300) + 1, 10),
    result,
    correlationId: `c-${pad(n * 7919, 8)}`,
    change,
  };
}

export const buildAudit = (): AuditEvent[] =>
  Array.from({ length: AUDIT_COUNT }, (_, i) => make(i + 1));
