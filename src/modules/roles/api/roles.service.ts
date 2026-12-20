import { api } from '@/foundation/platform/api';
import type { RoleDetail, RoleInput, RoleMatrix, Role } from './types';

export const rolesService = {
  matrix: (signal?: AbortSignal) => api.get<RoleMatrix>('/roles', { signal }),
  get: (id: string, signal?: AbortSignal) =>
    api.get<RoleDetail>(`/roles/${encodeURIComponent(id)}`, { signal }),
  create: (input: RoleInput) => api.post<Role>('/roles', input),
  update: (id: string, input: RoleInput, version: string) =>
    api.patch<Role>(`/roles/${encodeURIComponent(id)}`, input, {
      headers: { 'If-Match': version },
    }),
  remove: (id: string) => api.delete<null>(`/roles/${encodeURIComponent(id)}`),
};
