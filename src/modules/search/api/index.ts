import { api } from '@/foundation/platform/api';

// Giả định hợp đồng (design §5.5): server chỉ trả nhóm mà người dùng có quyền đọc; mỗi nhóm tối đa 5 mục.
export type SearchType = 'users' | 'products' | 'roles' | 'purchaseOrders';
export interface SearchGroup {
  type: SearchType;
  total: number;
  items: { id: string; label: string; secondary: string | null }[];
}

export const searchService = {
  search: (q: string, signal?: AbortSignal) =>
    api.get<{ groups: SearchGroup[] }>('/search', { query: { q }, signal }),
};
