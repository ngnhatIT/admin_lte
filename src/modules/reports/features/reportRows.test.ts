import type { TFunction } from 'i18next';
import { expect, test } from 'vitest';
import type { Report } from '../api';
import { reportRows, topSlices } from './reportRows';

// t giả: trả nguyên key để test không phụ thuộc bản dịch.
const t = ((k: string) => k) as unknown as TFunction;

test('reportRows: nhóm theo thời gian giữ khóa ISO gốc (CSV không mơ hồ ngày/tháng với Excel)', () => {
  const r: Report = {
    period: 'month',
    from: '2026-12-01',
    to: '2026-12-21',
    newUsers: [{ key: '2026-12-21', count: 3 }],
    productsByCategory: [{ key: 'hardware', count: 2 }],
    productsByStatus: [{ key: 'active', count: 2 }],
  };
  expect(reportRows(r, t)).toEqual([
    { metric: 'metric.newUsers', group: '2026-12-21', value: 3 },
    { metric: 'metric.productsByCategory', group: 'category.hardware', value: 2 },
    { metric: 'metric.productsByStatus', group: 'status.active', value: 2 },
  ]);
  expect(reportRows({ ...r, newUsers: [{ key: '2026-12', count: 9 }] }, t)[0]?.group).toBe(
    '2026-12',
  );
});

const slices = (...values: number[]) => values.map((value, i) => ({ label: `s${i}`, value }));

test('topSlices: sắp giảm dần, bỏ lát 0, tối đa 6 lát thì giữ nguyên', () => {
  expect(topSlices(slices(1, 0, 5, 3), 'Khác')).toEqual([
    { label: 's2', value: 5 },
    { label: 's3', value: 3 },
    { label: 's0', value: 1 },
  ]);
  expect(topSlices(slices(1, 2, 3, 4, 5, 6), 'Khác')).toHaveLength(6);
  expect(topSlices([], 'Khác')).toEqual([]);
});

test('topSlices: từ 7 lát trở lên giữ 5 lát lớn nhất và gộp phần còn lại vào "Khác"; tổng không đổi', () => {
  const out = topSlices(slices(10, 1, 9, 2, 8, 3, 7, 4, 6, 5), 'Khác');
  expect(out.map((s) => s.value)).toEqual([10, 9, 8, 7, 6, 15]);
  expect(out[5]).toEqual({ label: 'Khác', value: 15 });
  expect(out.reduce((n, s) => n + s.value, 0)).toBe(55);
});
