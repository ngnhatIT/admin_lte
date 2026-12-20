import { api } from '@/foundation/platform/api';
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
  create: (input: PurchaseOrderInput) => api.post<PurchaseOrder>('/purchase-orders', input),
  /** Gửi nguyên đơn (đầu đơn + toàn bộ dòng) vì dòng hàng là một khối. */
  update: (id: string, input: PurchaseOrderInput, version: string) =>
    api.patch<PurchaseOrder>(path(id), input, { headers: { 'If-Match': version } }),
  /** Mutation chuyển trạng thái (PO-R01, R11): không retry. */
  transition: (id: string, input: TransitionInput) =>
    api.post<PurchaseOrder>(`${path(id)}/transition`, input),
};
