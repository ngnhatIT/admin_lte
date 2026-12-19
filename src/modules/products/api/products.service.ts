import { api } from '@/foundation/platform/api';
import type { Product, ProductListQuery, ProductPage } from './types';

export const productsService = {
  list: (q: ProductListQuery, signal?: AbortSignal) =>
    api.get<ProductPage>('/products', { query: { ...q }, signal }),
  get: (id: string, signal?: AbortSignal) =>
    api.get<Product>(`/products/${encodeURIComponent(id)}`, { signal }),
};
