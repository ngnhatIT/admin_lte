import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DirtyStore, useConfirmLeave, useDirtyGuard, useTabActive } from './dirty';

describe('DirtyStore', () => {
  it('chỉ giữ scope dirty hoặc pending; sạch thì xóa', () => {
    const s = new DirtyStore();
    const fn = vi.fn();
    s.subscribe(fn);
    s.set('a', { dirty: true, pending: false });
    s.set('b', { dirty: false, pending: true });
    s.set('c', { dirty: false, pending: false });
    expect(s.ids()).toEqual(['a', 'b']);
    s.set('a', { dirty: false, pending: false });
    expect(s.ids()).toEqual(['b']);
    expect(fn).toHaveBeenCalledTimes(3); // c không phát sự kiện
  });
});

describe('ngoài workspace (story, test)', () => {
  it('guard không làm gì và rời đi chạy thẳng; tab luôn active', () => {
    const { result } = renderHook(() => ({
      g: useDirtyGuard({ dirty: true, pending: false }),
      c: useConfirmLeave(),
      a: useTabActive(),
    }));
    const go = vi.fn();
    result.current.g.confirmLeave(go);
    result.current.c(go);
    expect(go).toHaveBeenCalledTimes(2);
    expect(result.current.a).toBe(true);
  });
});
