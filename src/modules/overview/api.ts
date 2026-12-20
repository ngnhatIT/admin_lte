import { api } from '@/foundation/platform/api';

/** Backend chỉ trả phần mà tài khoản được xem; phần thiếu nghĩa là không có quyền. */
export interface OverviewData {
  users?: {
    total: number;
    locked: number;
    /** 12 tháng gần nhất tính tới tháng hiện tại (YYYY-MM), tháng không có thì 0. */
    byMonth?: { month: string; count: number }[];
    /** 5 người dùng tạo gần nhất. */
    newest?: { id: string; name: string; createdAt: string }[];
  };
  products?: {
    total: number;
    active: number;
    discontinued?: number;
    byCategory?: { category: string; count: number }[];
  };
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
