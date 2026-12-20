import { describe, expect, it } from 'vitest';
import { emptyPoForm, makePoSchema, toForm, toRequest } from './poFormModel';

const schema = makePoSchema((k) => k);
const valid = {
  supplier: '株式会社山田商事',
  expectedDate: '',
  note: '',
  lines: [{ sku: '00000007', quantity: '3', unitPrice: '128.450', taxRate: '8' }],
};

describe('poFormModel', () => {
  it('đổi chuỗi form sang request: số lượng là số, chuỗi rỗng là null, giữ SKU số 0 đầu', () => {
    expect(toRequest({ ...valid, supplier: '  NCC  ' })).toEqual({
      supplier: 'NCC',
      expectedDate: null,
      note: null,
      lines: [{ sku: '00000007', quantity: 3, unitPrice: '128.450', taxRate: 8 }],
    });
  });
  it('toForm ngược lại toRequest', () => {
    const o = {
      ...toRequest(valid),
      lines: [
        {
          sku: '00000007',
          quantity: 3,
          unitPrice: '128.450',
          taxRate: 8 as const,
          productName: 'A',
          unit: 'cái',
          amount: '385.35',
          tax: '30.83',
        },
      ],
    } as unknown as Parameters<typeof toForm>[0];
    expect(toForm(o)).toEqual(valid);
  });
  it('chặn: không có dòng, số lượng 0 hoặc thập phân, SKU trùng', () => {
    expect(schema.safeParse({ ...valid, lines: [] }).success).toBe(false);
    expect(
      schema.safeParse({ ...valid, lines: [{ ...valid.lines[0]!, quantity: '0' }] }).success,
    ).toBe(false);
    expect(
      schema.safeParse({ ...valid, lines: [{ ...valid.lines[0]!, quantity: '1.5' }] }).success,
    ).toBe(false);
    const dup = schema.safeParse({
      ...valid,
      lines: [valid.lines[0]!, { ...valid.lines[0]!, quantity: '2' }],
    });
    expect(dup.success).toBe(false);
    expect(dup.error?.issues[0]?.path).toEqual(['lines', 1, 'sku']);
  });
  it('đơn giá: ≥ 0, tối đa 3 chữ số thập phân; thuế suất chỉ 0/5/8/10', () => {
    const line = (p: Partial<(typeof valid.lines)[0]>) => ({
      ...valid,
      lines: [{ ...valid.lines[0]!, ...p }],
    });
    expect(schema.safeParse(line({ unitPrice: '0' })).success).toBe(true);
    expect(schema.safeParse(line({ unitPrice: '1.2345' })).success).toBe(false);
    expect(schema.safeParse(line({ unitPrice: '-1' })).success).toBe(false);
    expect(schema.safeParse(line({ taxRate: '7' })).success).toBe(false);
  });
  it('form trống ban đầu chưa hợp lệ (thiếu nhà cung cấp, SKU)', () => {
    expect(schema.safeParse(emptyPoForm).success).toBe(false);
    expect(schema.safeParse(valid).success).toBe(true);
  });
});
