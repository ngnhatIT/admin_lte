import { expect, test } from 'vitest';
import { cmpDecimal, cmpTime } from './compare';

test('P2: decimal so bằng BigInt, không mất độ chính xác ở số lớn', () => {
  expect(cmpDecimal('9007199254740993.01', '9007199254740993.02')).toBeLessThan(0);
  expect(cmpDecimal('128.450', '128.45')).toBe(0);
  expect(cmpDecimal('-5', '3')).toBeLessThan(0);
  expect(cmpDecimal('10', '9.99')).toBeGreaterThan(0);
});

test('P2: thời điểm trộn +07:00 và Z so theo thời điểm', () => {
  // 08:00+07:00 = 01:00Z, sớm hơn 02:00Z dù chuỗi "08:00..." lớn hơn "02:00..."
  expect(cmpTime('2026-01-01T08:00:00+07:00', '2026-01-01T02:00:00Z')).toBeLessThan(0);
});

test('P2: ngày không tồn tại bị từ chối; "hôm nay" theo múi giờ nghiệp vụ', async () => {
  const { isRealDate, todayInBusinessZone } = await import('./compare');
  expect(isRealDate('2027-02-31')).toBe(false);
  expect(isRealDate('2028-02-29')).toBe(true);
  // 20:30Z ngày 20 = 03:30 ngày 21 ở Việt Nam
  expect(todayInBusinessZone(new Date('2026-12-20T20:30:00Z'))).toBe('2026-12-21');
});
