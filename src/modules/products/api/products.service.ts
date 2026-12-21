import { api } from '@/foundation/platform/api';
import type { BulkItemResult } from '@/foundation/enterprise/grid';
import type { Product, ProductInput, ProductListQuery, ProductPage } from './types';

export const productsService = {
  list: (q: ProductListQuery, signal?: AbortSignal) =>
    api.get<ProductPage>('/products', { query: { ...q }, signal }),
  get: (id: string, signal?: AbortSignal) =>
    api.get<Product>(`/products/${encodeURIComponent(id)}`, { signal }),
  /** Mutation: không retry; mất kết quả → ApiError.outcome === 'unknown' (UX-05). */
  create: (input: ProductInput) => api.post<Product>('/products', input),
  update: (id: string, patch: Partial<ProductInput>, version: string) =>
    api.patch<Product>(`/products/${encodeURIComponent(id)}`, patch, {
      headers: { 'If-Match': version },
    }),
  /** Mutation: không retry; mất kết quả → ApiError.outcome === 'unknown' (UX-05). */
  remove: (id: string) => api.delete(`/products/${encodeURIComponent(id)}`),
  /** DG-14: kết quả theo từng bản ghi; không retry. */
  bulk: (action: 'discontinue' | 'delete', ids: string[]) =>
    api.post<{ results: BulkItemResult[] }>('/products/bulk', { action, ids }),
};
