// Nhật ký của mock: handler ghi sự kiện sau mỗi thao tác thật (đăng nhập/xuất, tạo/sửa/xóa/khóa).
import type { AuditAction, AuditEvent, AuditResource, AuditResult } from '@/modules/audit';
import { buildAudit } from '../fixtures/audit';
import { currentAccount } from './common';

export const auditDb: AuditEvent[] = buildAudit();
/** Số sự kiện có sẵn từ fixture; sự kiện sinh sau khi chạy có vị trí >= giá trị này. */
export const seedLength = auditDb.length;
/** Test: bỏ sự kiện phát sinh sau seed để test không phụ thuộc thứ tự chạy. */
export const resetAudit = () => {
  auditDb.length = seedLength;
};
let seq = auditDb.length;

/** Chỉ các trường này được tóm tắt trong nhật ký; không ghi giá trị nhạy cảm (PC-31). */
const SUMMARIZED = ['role', 'status', 'department', 'creditLimit', 'price', 'stock'];

export function changeOf(before: object, patch: object): AuditEvent['change'] {
  const b = before as Record<string, unknown>;
  const p = patch as Record<string, unknown>;
  for (const field of SUMMARIZED) {
    if (field in p && String(b[field] ?? '') !== String(p[field] ?? '')) {
      return { field, from: String(b[field] ?? '—'), to: String(p[field] ?? '—') };
    }
  }
  return null;
}

export function record(
  action: AuditAction,
  resourceType: AuditResource,
  resourceRef: string | null,
  o: {
    result?: AuditResult;
    change?: AuditEvent['change'];
    actor?: string;
    correlationId?: string;
  } = {},
) {
  seq += 1;
  auditDb.push({
    id: `e${seq}`,
    at: new Date().toISOString(),
    actor: o.actor ?? currentAccount()?.name ?? '—',
    action,
    resourceType,
    resourceRef,
    result: o.result ?? 'success',
    correlationId: o.correlationId ?? `c-${String(seq * 7919).padStart(8, '0')}`,
    change: o.change ?? null,
  });
}
