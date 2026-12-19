import { api } from '@/foundation/platform/api';
import type { AuditListQuery, AuditPage } from './types';

export const auditService = {
  list: (q: AuditListQuery, signal?: AbortSignal) =>
    api.get<AuditPage>('/audit', { query: { ...q }, signal }),
};
