import { api } from '@/foundation/platform/api';
import type { BulkAction, BulkResult, Page, User, UserInput, UserListQuery } from './types';

export const departmentsService = {
  list: (signal?: AbortSignal) => api.get<{ items: string[] }>('/departments', { signal }),
};

export interface RoleOption {
  id: string;
  name: string;
  system: boolean;
  /** Server tính: người gọi được gán vai trò này (tập quyền ⊆ quyền của họ). */
  grantable: boolean;
}
export const rolesLookupService = {
  list: (signal?: AbortSignal) => api.get<{ items: RoleOption[] }>('/roles/options', { signal }),
};

export const usersService = {
  list: (q: UserListQuery, signal?: AbortSignal) =>
    api.get<Page<User>>('/users', { query: { ...q }, signal }),
  get: (id: string, signal?: AbortSignal) =>
    api.get<User>(`/users/${encodeURIComponent(id)}`, { signal }),
  create: (input: UserInput) => api.post<User>('/users', input),
  update: (id: string, patch: Partial<UserInput>, version: string) =>
    api.patch<User>(`/users/${encodeURIComponent(id)}`, patch, {
      headers: { 'If-Match': version },
    }),
  /** Mutation: không retry; mất kết quả → ApiError.outcome === 'unknown' (UX-05). */
  bulk: (action: BulkAction, ids: string[]) => api.post<BulkResult>('/users/bulk', { action, ids }),
  remove: (id: string) => api.delete(`/users/${encodeURIComponent(id)}`),
};
