import { api } from '@/foundation/platform/api';
import type { AuditEvent, AuditListQuery, AuditPage } from './types';

export const auditService = {
  list: (q: AuditListQuery, signal?: AbortSignal) =>
    api.get<AuditPage>('/audit', { query: { ...q }, signal }),
  /** Hoạt động gần đây của chính người đăng nhập; không cần audit.read. */
  mine: (limit: number, signal?: AbortSignal) =>
    api.get<{ rows: AuditEvent[] }>('/account/activity', { query: { limit }, signal }),
};
