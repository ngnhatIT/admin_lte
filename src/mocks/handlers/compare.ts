// P2: so sánh đúng kiểu cho sort của mock (backend thật phải làm tương tự).

/** Decimal dạng chuỗi so bằng BigInt, không qua Number (mất độ chính xác với số lớn). */
export function cmpDecimal(a: string, b: string): number {
  const split = (s: string) => {
    const [i = '0', f = ''] = s.split('.');
    return { i, f };
  };
  const x = split(a);
  const y = split(b);
  const scale = Math.max(x.f.length, y.f.length);
  const big = (p: { i: string; f: string }) => {
    const v = BigInt(p.i.replace('-', '') + p.f.padEnd(scale, '0'));
    return p.i.startsWith('-') ? -v : v;
  };
  const d = big(x) - big(y);
  return d < 0n ? -1 : d > 0n ? 1 : 0;
}

/** Thời điểm ISO có thể trộn `+07:00` và `Z`: so theo thời điểm, không theo chuỗi. */
export const cmpTime = (a: string, b: string): number => Date.parse(a) - Date.parse(b);

/** `YYYY-MM-DD` phải là ngày có thật (không nhận 2027-02-31). */
export const isRealDate = (s: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

/** Hôm nay theo múi giờ nghiệp vụ (không theo giờ trình duyệt), dạng `YYYY-MM-DD`. */
export const todayInBusinessZone = (now = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(now);
