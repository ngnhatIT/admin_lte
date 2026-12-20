// View model form Đơn mua hàng: số lượng nhập dạng chuỗi, gửi lên là số nguyên; '' ngày/ghi chú → null.
import { z } from 'zod';
import { PRICE_RE, TAX_RATES, type TaxRate } from '../../api/money';
import { MAX_LINES, type PurchaseOrder, type PurchaseOrderInput } from '../../api/types';

type T = (key: string, o?: Record<string, unknown>) => string;

export const makePoSchema = (t: T) =>
  z.object({
    supplier: z
      .string()
      .refine((s) => s.trim().length > 0, t('v.required'))
      .refine((s) => s.length <= 200, t('v.max', { count: 200 })),
    expectedDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, t('v.date')),
    note: z.string().max(1000, t('v.max', { count: 1000 })),
    lines: z
      .array(
        z.object({
          sku: z.string().regex(/^\d{4,12}$/, t('v.sku')),
          quantity: z
            .string()
            .regex(/^[1-9]\d{0,6}$/, t('v.quantity'))
            .refine((q) => Number(q) <= 1_000_000, t('v.quantityMax')),
          unitPrice: z.string().regex(PRICE_RE, t('v.price')),
          taxRate: z.enum(TAX_RATES.map(String) as [string, ...string[]]),
        }),
      )
      .min(1, t('v.linesMin'))
      .max(MAX_LINES, t('v.linesMax', { count: MAX_LINES }))
      .superRefine((lines, ctx) => {
        const seen = new Set<string>();
        lines.forEach((l, i) => {
          if (l.sku && seen.has(l.sku))
            ctx.addIssue({ code: 'custom', path: [i, 'sku'], message: t('v.duplicate') });
          seen.add(l.sku);
        });
      }),
  });
export type PoFormValues = z.infer<ReturnType<typeof makePoSchema>>;

export const emptyLine = { sku: '', quantity: '1', unitPrice: '', taxRate: '10' };
export const emptyPoForm: PoFormValues = {
  supplier: '',
  expectedDate: '',
  note: '',
  lines: [emptyLine],
};

export const toForm = (o: PurchaseOrder): PoFormValues => ({
  supplier: o.supplier,
  expectedDate: o.expectedDate ?? '',
  note: o.note ?? '',
  lines: o.lines.map((l) => ({
    sku: l.sku,
    quantity: String(l.quantity),
    unitPrice: l.unitPrice,
    taxRate: String(l.taxRate),
  })),
});

export const toRequest = (v: PoFormValues): PurchaseOrderInput => ({
  supplier: v.supplier.trim(),
  expectedDate: v.expectedDate || null,
  note: v.note.trim() || null,
  lines: v.lines.map((l) => ({
    sku: l.sku,
    quantity: Number(l.quantity),
    unitPrice: l.unitPrice,
    taxRate: Number(l.taxRate) as TaxRate,
  })),
});
