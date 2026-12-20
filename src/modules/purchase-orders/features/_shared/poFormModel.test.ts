import { describe, expect, it } from 'vitest';
import { emptyPoForm, makePoSchema, toForm, toRequest } from './poFormModel';

const schema = makePoSchema((k) => k);
const valid = {
  supplier: '株式会社山田商事',
  expectedDate: '',
  note: '',
  lines: [{ sku: '00000007', quantity: '3' }],
};

describe('poFormModel', () => {
  it('đổi chuỗi form sang request: số lượng là số, chuỗi rỗng là null, giữ SKU số 0 đầu', () => {
    expect(toRequest({ ...valid, supplier: '  NCC  ' })).toEqual({
      supplier: 'NCC',
      expectedDate: null,
      note: null,
      lines: [{ sku: '00000007', quantity: 3 }],
    });
  });
  it('toForm ngược lại toRequest', () => {
    const o = {
      id: 'po1',
      code: 'PO-000001',
      status: 'draft' as const,
      createdBy: 'x',
      createdAt: '',
      updatedAt: '',
      ...toRequest(valid),
      lines: [{ sku: '00000007', quantity: 3, productName: 'A', unit: 'cái' }],
    };
    expect(toForm(o)).toEqual(valid);
  });
  it('chặn: không có dòng, số lượng 0 hoặc thập phân, SKU trùng', () => {
    expect(schema.safeParse({ ...valid, lines: [] }).success).toBe(false);
    expect(schema.safeParse({ ...valid, lines: [{ sku: '0007', quantity: '0' }] }).success).toBe(
      false,
    );
    expect(schema.safeParse({ ...valid, lines: [{ sku: '0007', quantity: '1.5' }] }).success).toBe(
      false,
    );
    const dup = schema.safeParse({
      ...valid,
      lines: [
        { sku: '0007', quantity: '1' },
        { sku: '0007', quantity: '2' },
      ],
    });
    expect(dup.success).toBe(false);
    expect(dup.error?.issues[0]?.path).toEqual(['lines', 1, 'sku']);
  });
  it('form trống ban đầu chưa hợp lệ (thiếu nhà cung cấp, SKU)', () => {
    expect(schema.safeParse(emptyPoForm).success).toBe(false);
    expect(schema.safeParse(valid).success).toBe(true);
  });
});
