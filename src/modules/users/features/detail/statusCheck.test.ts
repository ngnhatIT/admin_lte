import { expect, it } from 'vitest';
import { readStatusCheck } from './statusCheck';

it('refetch lỗi nhưng còn data cache cũ → failed (không coi là đã áp dụng)', async () => {
  const r = await readStatusCheck(
    async () => ({ data: { status: 'locked' }, isError: true }),
    'lock',
  );
  expect(r).toBe('failed');
});
it('refetch ném lỗi hoặc không có data → failed', async () => {
  expect(await readStatusCheck(() => Promise.reject(new Error('x')), 'lock')).toBe('failed');
  expect(await readStatusCheck(async () => ({ isError: false }), 'lock')).toBe('failed');
});
it('đọc thành công: khớp trạng thái mong muốn → applied, không khớp → notDone', async () => {
  const ok = (status: string) => async () => ({ data: { status }, isError: false });
  expect(await readStatusCheck(ok('locked'), 'lock')).toBe('applied');
  expect(await readStatusCheck(ok('active'), 'unlock')).toBe('applied');
  expect(await readStatusCheck(ok('active'), 'lock')).toBe('notDone');
});
