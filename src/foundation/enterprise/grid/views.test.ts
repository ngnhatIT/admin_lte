import { beforeEach, describe, expect, it } from 'vitest';
import { readViews, upsertView, writeViews, MAX_VIEWS, type ViewSchema } from './views';

const schema: ViewSchema = {
  columns: ['a', 'b', 'c'],
  required: ['a'],
  filters: ['status'],
  sortable: ['b'],
};
beforeEach(() => localStorage.clear());

describe('saved views (AC-22)', () => {
  it('bỏ ID cột/filter/sort không còn tồn tại, giữ phần hợp lệ', () => {
    writeViews('g', [
      {
        name: 'V',
        hidden: ['b', 'zzz', 'a'],
        filters: { status: 'x', gone: 'y' },
        sort: [
          { id: 'b', desc: true },
          { id: 'gone', desc: false },
        ],
      },
    ]);
    expect(readViews('g', schema)).toEqual([
      { name: 'V', hidden: ['b'], filters: { status: 'x' }, sort: [{ id: 'b', desc: true }] },
    ]);
  });
  it('dữ liệu hỏng hoặc sai version trả rỗng', () => {
    localStorage.setItem('eaf.grid.g.views', '{bad');
    expect(readViews('g', schema)).toEqual([]);
    localStorage.setItem('eaf.grid.g.views', JSON.stringify({ v: 9, views: [] }));
    expect(readViews('g', schema)).toEqual([]);
  });
  it('cùng tên ghi đè, tên rỗng và vượt giới hạn bị từ chối', () => {
    const v = { name: ' X ', hidden: [], filters: {}, sort: [] };
    const one = upsertView([], v)!;
    expect(upsertView(one, { ...v, hidden: ['b'] })!).toHaveLength(1);
    expect(upsertView([], { ...v, name: '  ' })).toBeNull();
    const full = Array.from({ length: MAX_VIEWS }, (_, i) => ({ ...v, name: `n${i}` }));
    expect(upsertView(full, v)).toBeNull();
  });
});
