import { api } from '@/foundation/platform/api';
import type { ProductListQuery, ProductPage } from './types';

export const productsService = {
  list: (q: ProductListQuery, signal?: AbortSignal) =>
    api.get<ProductPage>('/products', { query: { ...q }, signal }),
};
