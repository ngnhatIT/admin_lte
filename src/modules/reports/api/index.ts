import { api } from '@/foundation/platform/api';

// Giả định hợp đồng (design §5.5): kỳ là tháng/quý/năm hiện tại tính tới hôm nay; server gộp số liệu.
export const PERIODS = ['month', 'quarter', 'year'] as const;
export type Period = (typeof PERIODS)[number];
export interface Bucket {
  key: string;
  count: number;
}
export interface Report {
  period: Period;
  from: string;
  to: string;
  /** key = YYYY-MM-DD (kỳ tháng) hoặc YYYY-MM (quý, năm). */
  newUsers: Bucket[];
  productsByCategory: Bucket[];
  productsByStatus: Bucket[];
  /** Chỉ có khi người xem có `audit.read`. */
  actionsByType?: Bucket[];
}

export const reportsService = {
  get: (period: Period, signal?: AbortSignal) =>
    api.get<Report>('/reports', { query: { period }, signal }),
};
