import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useDelayedVisible } from './useDelayedVisible';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

it('không hiện nếu xong trong 300ms (AC-31: 200ms)', () => {
  const { result, rerender } = renderHook(({ l }) => useDelayedVisible(l), {
    initialProps: { l: true },
  });
  tick(200);
  rerender({ l: false });
  tick(1000);
  expect(result.current).toBe(false);
});

it('hiện sau 300ms và giữ tối thiểu 500ms', () => {
  const { result, rerender } = renderHook(({ l }) => useDelayedVisible(l), {
    initialProps: { l: true },
  });
  tick(300);
  expect(result.current).toBe(true);
  tick(100);
  rerender({ l: false });
  expect(result.current).toBe(true);
  tick(399);
  expect(result.current).toBe(true);
  tick(1);
  expect(result.current).toBe(false);
});
