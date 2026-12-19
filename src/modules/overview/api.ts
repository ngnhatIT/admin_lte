import { api } from '@/foundation/platform/api';

/** Backend chỉ trả phần mà tài khoản được xem; phần thiếu nghĩa là không có quyền. */
export interface OverviewData {
  users?: { total: number; locked: number };
  products?: { total: number; active: number };
  /** Sự kiện mới nhất; chỉ có khi tài khoản có quyền xem nhật ký. */
  recent?: {
    id: string;
    at: string;
    actor: string;
    action: string;
    resourceType: string;
    resourceRef: string | null;
    result: string;
  }[];
}

export const overviewService = {
  get: (signal?: AbortSignal) => api.get<OverviewData>('/overview', { signal }),
};
