import { describe, expect, it } from 'vitest';
import { buildGridParams, canonicalQuery, parseGridQuery } from './urlQuery';

const spec = { filterIds: ['status', 'role'], sortIds: ['name', 'code'] };
const parse = (s: string) => parseGridQuery(new URLSearchParams(s), spec);

describe('grid ↔ URL (WS-11 allowlist)', () => {
  it('round-trip', () => {
    const q = parse('q=Trần&f.status=locked&sort=name:desc&page=3&size=50');
    expect(q).toMatchObject({
      search: 'Trần',
      filters: { status: 'locked' },
      page: 3,
      pageSize: 50,
    });
    expect(q.sort).toEqual([{ id: 'name', desc: true }]);
    expect(canonicalQuery(parse(buildGridParams(q).toString()))).toBe(canonicalQuery(q));
  });
  it('bỏ tham số ngoài allowlist hoặc không hợp lệ', () => {
    const q = parse('f.secret=1&f.status=x&sort=password:asc&page=-2&size=999&token=abc');
    expect(q.filters).toEqual({ status: 'x' });
    expect(q.sort).toEqual([]);
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(25);
    expect(buildGridParams(q).toString()).toBe('f.status=x');
  });
  it('giá trị mặc định không ghi ra URL', () => {
    expect(buildGridParams(parse('')).toString()).toBe('');
  });
});
