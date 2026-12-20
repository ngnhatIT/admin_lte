import { describe, expect, it } from 'vitest';
import { computeTotals, fromCents, toMilli } from './money';

describe('money (PO-R10)', () => {
  it('đọc đơn giá chính xác, không qua float', () => {
    expect(toMilli('128.45')).toBe(128450n);
    expect(toMilli('0.1')).toBe(100n);
    expect(toMilli('7')).toBe(7000n);
    expect(fromCents(5n)).toBe('0.05');
    expect(fromCents(123456n)).toBe('1234.56');
  });
  it('làm tròn half-up ở thành tiền và thuế từng dòng', () => {
    // 0.005 × 1 = 0.005 → 0.01 (half-up); float sẽ cho 0.00 ở nhiều trường hợp
    expect(computeTotals([{ unitPrice: '0.005', quantity: 1, taxRate: 0 }]).total).toBe('0.01');
    // 0.105 × 3 = 0.315 → 0.32; thuế 10% của 0.32 = 0.032 → 0.03
    const r = computeTotals([{ unitPrice: '0.105', quantity: 3, taxRate: 10 }]);
    expect(r.lines[0]).toEqual({ amount: '0.32', tax: '0.03' });
    expect(r.total).toBe('0.35');
  });
  it('tổng = Σ thành tiền + Σ thuế dòng (làm tròn theo dòng, không theo tổng)', () => {
    const r = computeTotals([
      { unitPrice: '0.05', quantity: 1, taxRate: 10 }, // thuế 0.005 → 0.01
      { unitPrice: '0.05', quantity: 1, taxRate: 10 }, // thuế 0.01
    ]);
    expect(r).toMatchObject({ subtotal: '0.10', taxTotal: '0.02', total: '0.12' });
  });
  it('số lớn vẫn chính xác', () => {
    expect(
      computeTotals([{ unitPrice: '999999999.999', quantity: 1_000_000, taxRate: 8 }]).subtotal,
    ).toBe('999999999999000.00');
  });
});
