import { z } from 'zod';
import type { Role, RoleInput } from '../../api/types';

type T = (key: string) => string;

export const makeRoleSchema = (t: T) =>
  z.object({
    name: z
      .string()
      .refine((s) => s.trim().length > 0, t('v.required'))
      .refine((s) => s.trim().length <= 60, t('v.nameLength')),
    description: z.string(),
    permissions: z.array(z.string()).min(1, t('v.permissions')),
  });
export type RoleFormValues = z.infer<ReturnType<typeof makeRoleSchema>>;

export const FIELDS = ['name', 'description', 'permissions'] as const;
export const emptyRoleForm: RoleFormValues = {
  name: '',
  description: '',
  permissions: ['overview.read'],
};

export const toForm = (r: Role): RoleFormValues => ({
  name: r.name,
  description: r.description ?? '',
  permissions: [...r.permissions],
});

export const toRequest = (v: RoleFormValues): RoleInput => ({
  name: v.name.trim(),
  description: v.description.trim() || null,
  permissions: v.permissions,
});

/** P0-3: bản server đã khớp name + description + permissions (đã sort) của lần gửi này chưa? */
export function isRoleApplied(current: Role, submitted: RoleFormValues): boolean {
  const a = toRequest(toForm(current));
  const b = toRequest(submitted);
  const key = (r: RoleInput) => JSON.stringify([r.name, r.description, [...r.permissions].sort()]);
  return key(a) === key(b);
}
