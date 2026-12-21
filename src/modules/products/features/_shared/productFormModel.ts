// View model của form Products: API DTO → form values → request DTO (FM-25). Decimal luôn là chuỗi.
import { z } from 'zod';
import { buildPatch } from '@/foundation/enterprise/form';
import { PRODUCT_CATEGORIES, type Product, type ProductInput } from '../../api/types';

type T = (key: string) => string;

export const makeProductSchema = (t: T) =>
  z.object({
    sku: z.string().regex(/^\d{4,12}$/, t('v.sku')),
    name: z.string().refine((s) => s.trim().length > 0, t('v.required')),
    category: z.enum(PRODUCT_CATEGORIES as [string, ...string[]]),
    price: z.string().regex(/^\d+(\.\d{1,3})?$/, t('v.price')),
    /** '' = không theo dõi tồn kho (null). */
    stock: z.string().regex(/^\d{0,9}$/, t('v.stock')),
    status: z.enum(['active', 'discontinued']),
    unit: z.string().refine((s) => s.trim().length > 0, t('v.required')),
    description: z.string(),
  });
export type ProductFormValues = z.infer<ReturnType<typeof makeProductSchema>>;

export const FIELDS = [
  'sku',
  'name',
  'category',
  'price',
  'stock',
  'status',
  'unit',
  'description',
] as const satisfies readonly (keyof ProductFormValues)[];

export const emptyProductForm: ProductFormValues = {
  sku: '',
  name: '',
  category: 'hardware',
  price: '',
  stock: '',
  status: 'active',
  unit: '',
  description: '',
};

export const toForm = (p: Product): ProductFormValues => ({
  sku: p.sku,
  name: p.name,
  category: p.category,
  price: p.price,
  stock: p.stock === null ? '' : String(p.stock),
  status: p.status,
  unit: p.unit,
  description: p.description ?? '',
});

/** FM-03: Nhân bản bỏ id, version, trường audit (toForm chỉ lấy field cho phép); SKU là định danh duy nhất nên để trống. */
export const toDuplicate = (p: Product): ProductFormValues => ({ ...toForm(p), sku: '' });

const toField = <K extends keyof ProductFormValues>(k: K, v: ProductFormValues[K]) =>
  k === 'stock' ? (v === '' ? null : Number(v)) : k === 'description' ? v || null : v;

export const toRequest = (v: ProductFormValues): ProductInput =>
  Object.fromEntries(FIELDS.map((k) => [k, toField(k, v[k])])) as unknown as ProductInput;

/**
 * Bản server đã chứa mọi field lần gửi này định đổi chưa? So ở dạng request (U5: "007" → 7).
 */
export function isPatchApplied(
  baseline: ProductFormValues,
  submitted: ProductFormValues,
  current: Product,
): boolean {
  const want = toRequestPatch(baseline, submitted);
  const have = toRequest(toForm(current)) as unknown as Record<string, unknown>;
  return Object.entries(want).every(([k, v]) => Object.is(have[k], v));
}

/** Partial update: chỉ field đổi so với baseline (FM-25). */
export function toRequestPatch(
  baseline: ProductFormValues,
  values: ProductFormValues,
): Partial<ProductInput> {
  const patch = buildPatch(baseline, values, FIELDS);
  return Object.fromEntries(
    (Object.keys(patch) as (keyof typeof patch)[]).map((k) => [k, toField(k, patch[k] as never)]),
  ) as Partial<ProductInput>;
}
