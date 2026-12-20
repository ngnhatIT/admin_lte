// View model của form Users (FM-25): API DTO → form values → request DTO. Allowlist rõ ràng, không gửi ngược raw response.
import { z } from 'zod';
import { buildPatch } from '@/foundation/enterprise/form';
import type { User, UserInput } from '../../api/types';

type T = (key: string) => string;

/** FM-06: không trim/normalize toàn cục; chuỗi rỗng ↔ null chỉ ở field được khai báo bên dưới. */
export const makeUserSchema = (t: T) =>
  z.object({
    code: z.string().regex(/^\d{4,12}$/, t('v.code')),
    name: z.string().refine((s) => s.trim().length > 0, t('v.required')),
    email: z.string().regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, t('v.email')),
    role: z.string().min(1),
    status: z.enum(['active', 'locked']),
    department: z.string().nullable(),
    /** Decimal luôn là chuỗi, tối đa 3 chữ số thập phân; '' = không có. */
    creditLimit: z.string().regex(/^(\d+(\.\d{1,3})?)?$/, t('v.decimal')),
    /** Date-only ISO; '' = không có. */
    birthDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, t('v.date')),
  });
export type UserFormValues = z.infer<ReturnType<typeof makeUserSchema>>;

export const FIELDS = [
  'code',
  'name',
  'email',
  'role',
  'status',
  'department',
  'creditLimit',
  'birthDate',
] as const satisfies readonly (keyof UserFormValues)[];

export const emptyUserForm: UserFormValues = {
  code: '',
  name: '',
  email: '',
  role: 'viewer',
  status: 'active',
  department: null,
  creditLimit: '',
  birthDate: '',
};

export const toForm = (u: User): UserFormValues => ({
  code: u.code,
  name: u.name,
  email: u.email,
  role: u.role,
  status: u.status,
  department: u.department,
  creditLimit: u.creditLimit ?? '',
  birthDate: u.birthDate ?? '',
});

/**
 * FM-03: Duplicate loại bỏ id, version, audit; chỉ sao chép field được phép.
 * Mã và email là định danh duy nhất nên để trống; ngày sinh là dữ liệu cá nhân nên không sao chép.
 */
export const toDuplicate = (u: User): UserFormValues => ({
  ...emptyUserForm,
  name: u.name,
  role: u.role,
  department: u.department,
  creditLimit: u.creditLimit ?? '',
});

const toInputField = <K extends keyof UserFormValues>(k: K, v: UserFormValues[K]) =>
  (k === 'creditLimit' || k === 'birthDate' ? v || null : v) as UserInput[K & keyof UserInput];

export const toRequest = (v: UserFormValues): UserInput => ({
  code: v.code,
  name: v.name,
  email: v.email,
  role: v.role,
  status: v.status,
  department: v.department,
  creditLimit: v.creditLimit || null,
  birthDate: v.birthDate || null,
});

/**
 * P0-3: bản server đã chứa mọi field mà lần gửi này định đổi chưa? Không dựa vào `version`
 * (người khác sửa cũng làm version đổi).
 */
export function isPatchApplied(
  baseline: UserFormValues,
  submitted: UserFormValues,
  current: User,
): boolean {
  const want = toRequestPatch(baseline, submitted);
  const have = toRequest(toForm(current)) as unknown as Record<string, unknown>;
  return Object.entries(want).every(([k, v]) => Object.is(have[k], v));
}

/** Partial update: chỉ field đổi so với baseline (FM-25). */
export function toRequestPatch(
  baseline: UserFormValues,
  values: UserFormValues,
): Partial<UserInput> {
  const patch = buildPatch(baseline, values, FIELDS);
  const out: Partial<UserInput> = {};
  for (const k of Object.keys(patch) as (keyof typeof patch)[]) {
    (out as Record<string, unknown>)[k] = toInputField(k, patch[k] as never);
  }
  return out;
}
