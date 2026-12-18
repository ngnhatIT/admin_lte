import { api } from '@/foundation/platform/api';

/** Backend chỉ trả phần mà tài khoản được xem; phần thiếu nghĩa là không có quyền. */
export interface OverviewData {
  users?: { total: number; locked: number };
  products?: { total: number; active: number };
}

export const overviewService = {
  get: (signal?: AbortSignal) => api.get<OverviewData>('/overview', { signal }),
};
