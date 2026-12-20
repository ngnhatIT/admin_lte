// PO-R10: tiền tính bằng BigInt (không float), làm tròn half-up về 2 chữ số. Client và server mock dùng chung.
export const TAX_RATES = [0, 5, 8, 10] as const;
export type TaxRate = (typeof TAX_RATES)[number];
export const CURRENCY = 'USD';
export const PRICE_RE = /^\d{1,9}(\.\d{1,3})?$/;

/** "12.5" → 12500n (phần nghìn). Gọi sau khi đã kiểm PRICE_RE. */
export function toMilli(price: string): bigint {
  const [int = '0', frac = ''] = price.split('.');
  return BigInt(int) * 1000n + BigInt(frac.padEnd(3, '0'));
}

/** n / d làm tròn half-up, n ≥ 0. */
const divHalfUp = (n: bigint, d: bigint) => (2n * n + d) / (2n * d);

/** Cent → "1234.50". */
export function fromCents(c: bigint): string {
  const s = c.toString().padStart(3, '0');
  return `${s.slice(0, -2)}.${s.slice(-2)}`;
}

export interface MoneyLine {
  unitPrice: string;
  quantity: number;
  taxRate: number;
}

export function lineCents(l: MoneyLine) {
  const amount = divHalfUp(toMilli(l.unitPrice) * BigInt(l.quantity), 10n); // phần nghìn → cent
  const tax = divHalfUp(amount * BigInt(l.taxRate), 100n);
  return { amount, tax };
}

export function computeTotals(lines: MoneyLine[]) {
  let subtotal = 0n;
  let taxTotal = 0n;
  const out = lines.map((l) => {
    const c = lineCents(l);
    subtotal += c.amount;
    taxTotal += c.tax;
    return { amount: fromCents(c.amount), tax: fromCents(c.tax) };
  });
  return {
    lines: out,
    subtotal: fromCents(subtotal),
    taxTotal: fromCents(taxTotal),
    total: fromCents(subtotal + taxTotal),
    totalCents: subtotal + taxTotal,
  };
}
