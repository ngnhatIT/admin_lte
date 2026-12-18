import { expect, test } from 'vitest';
import { formatCurrency, formatDate, formatDateTime, formatNumber, formatPercent } from './format';

const ws = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');
const tokyo = { timeZone: 'Asia/Tokyo', browserTimeZone: 'Asia/Ho_Chi_Minh' };

test('date-only không đổi theo timezone', () => {
  expect(formatDate('2026-12-18', 'vi')).toBe('18/12/2026');
  expect(formatDate('2026-12-18', 'ja')).toBe('2026/12/18');
  expect(formatDate('2026-12-18', 'en')).toBe('18 Dec 2026');
});

test('datetime: offset chỉ hiện khi khác trình duyệt', () => {
  const iso = '2026-12-18T13:15:00+07:00';
  const same = { timeZone: 'Asia/Ho_Chi_Minh', browserTimeZone: 'Asia/Bangkok' };
  expect(formatDateTime(iso, 'vi', same)).toBe('18/12/2026 13:15');
  expect(formatDateTime(iso, 'en', same)).toBe('18 Dec 2026, 13:15');
  expect(formatDateTime(iso, 'ja', tokyo)).toBe('2026/12/18 15:15 (JST)');
  expect(formatDateTime(iso, 'vi', { timeZone: 'Asia/Ho_Chi_Minh', browserTimeZone: 'UTC' })).toBe(
    '18/12/2026 13:15 (GMT+7)',
  );
  expect(formatDateTime(iso, 'vi', { browserTimeZone: 'UTC' })).toContain('13:15');
});

test('số: decimal chuỗi giữ precision', () => {
  expect(formatNumber(1234567.89, 'vi')).toBe('1.234.567,89');
  expect(formatNumber('1234567.89', 'ja')).toBe('1,234,567.89');
  expect(formatNumber('128.450', 'vi')).toBe('128,450');
  expect(formatNumber('12345678901234567890.123456', 'en')).toBe(
    '12,345,678,901,234,567,890.123456',
  );
});

test('ghi đè dấu phân cách theo tenant', () => {
  const separators = { thousands: ',', decimal: '.' };
  expect(formatNumber('1234567.89', 'vi', { separators })).toBe('1,234,567.89');
  expect(ws(formatCurrency(1234567, 'VND', 'vi', { separators }))).toBe('1,234,567 ₫');
});

test('tiền tệ: precision theo mã (Intl, chuẩn hóa khoảng trắng)', () => {
  expect(ws(formatCurrency('1234567', 'VND', 'vi'))).toBe('1.234.567 ₫');
  expect(ws(formatCurrency('1234567', 'VND', 'en'))).toBe('₫1,234,567');
  expect(ws(formatCurrency(1234567, 'JPY', 'vi'))).toBe('1.234.567 ¥');
  expect(ws(formatCurrency(1234567, 'JPY', 'en'))).toBe('¥1,234,567');
  expect(ws(formatCurrency(1234.56, 'USD', 'vi'))).toBe('1.234,56 US$');
  expect(ws(formatCurrency('1234.56', 'USD', 'en'))).toBe('$1,234.56');
  expect(ws(formatCurrency('1234.56', 'USD', 'ja'))).toBe('$1,234.56');
  expect(formatCurrency('1234.5', 'VND', 'en')).toBe('₫1,235'); // precision theo tiền tệ
});

test('phần trăm theo thang', () => {
  expect(formatPercent(0.125, 'fraction', 'vi')).toBe('12,5%');
  expect(formatPercent('12.5', 'percent', 'en')).toBe('12.5%');
  expect(formatPercent(12.5, 'percent', 'ja')).toBe('12.5%');
});

test('null/undefined/không hợp lệ -> "—"', () => {
  for (const v of [null, undefined, 'abc', NaN]) {
    expect(formatNumber(v as never, 'vi')).toBe('—');
    expect(formatCurrency(v as never, 'VND', 'vi')).toBe('—');
    expect(formatPercent(v as never, 'fraction', 'vi')).toBe('—');
  }
  expect(formatDate(null, 'vi')).toBe('—');
  expect(formatDateTime(undefined, 'vi')).toBe('—');
  expect(formatDateTime('không phải ngày', 'vi')).toBe('—');
});
