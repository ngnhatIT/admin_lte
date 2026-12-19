import { api } from '@/foundation/platform/api';
import type { RoleMatrix } from './types';

export const rolesService = {
  matrix: (signal?: AbortSignal) => api.get<RoleMatrix>('/roles', { signal }),
};
