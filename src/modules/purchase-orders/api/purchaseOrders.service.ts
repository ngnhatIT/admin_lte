import { api, isApiError } from '@/foundation/platform/api';
import type { BulkItemResult } from '@/foundation/enterprise/grid';
import type {
  PurchaseOrder,
  PurchaseOrderInput,
  PurchaseOrderListQuery,
  PurchaseOrderPage,
  TransitionInput,
} from './types';

const path = (id: string) => `/purchase-orders/${encodeURIComponent(id)}`;

export const purchaseOrdersService = {
  list: (q: PurchaseOrderListQuery, signal?: AbortSignal) =>
    api.get<PurchaseOrderPage>('/purchase-orders', { query: { ...q }, signal }),
  get: (id: string, signal?: AbortSignal) => api.get<PurchaseOrder>(path(id), { signal }),
  /** Mutation: không retry; mất kết quả → ApiError.outcome === 'unknown' (UX-05, PC-25). */
  create: (input: PurchaseOrderInput, idempotencyKey?: string) =>
    api.post<PurchaseOrder>('/purchase-orders', input, {
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
    }),
  /** U3: tìm đơn đã tạo bằng khóa idempotency; null nếu chưa có (chỉ đọc). */
  findByRef: async (ref: string): Promise<PurchaseOrder | null> => {
    try {
      return await api.get<PurchaseOrder>(`/purchase-orders/by-ref/${encodeURIComponent(ref)}`);
    } catch (e) {
      if (isApiError(e) && e.category === 'not-found') return null;
      throw e;
    }
  },
  /** Gửi nguyên đơn (đầu đơn + toàn bộ dòng) vì dòng hàng là một khối. */
  update: (id: string, input: PurchaseOrderInput, version: string) =>
    api.patch<PurchaseOrder>(path(id), input, { headers: { 'If-Match': version } }),
  /** Mutation chuyển trạng thái (PO-R01, R11): không retry. */
  transition: (id: string, input: TransitionInput) =>
    api.post<PurchaseOrder>(`${path(id)}/transition`, input),
  /** DG-14: gửi duyệt/duyệt/hủy nhiều đơn, mỗi đơn kiểm lại theo đúng quy tắc của thao tác đơn lẻ; không retry. */
  bulk: (action: 'submit' | 'approve' | 'cancel', ids: string[]) =>
    api.post<{ results: BulkItemResult[] }>('/purchase-orders/bulk', { action, ids }),
};
