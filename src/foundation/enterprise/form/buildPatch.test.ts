import { describe, expect, it } from 'vitest';
import { buildPatch, flattenErrors } from './useEntityForm';

describe('buildPatch (FM-25)', () => {
  const base = { name: 'A', dept: 'X' as string | null, code: '001', version: '3' };
  it('chỉ gồm field được phép và đã đổi; null khác omitted', () => {
    expect(
      buildPatch(base, { ...base, dept: null, version: '9' }, ['name', 'dept', 'code']),
    ).toEqual({
      dept: null,
    });
    expect(buildPatch(base, base, ['name', 'dept'])).toEqual({});
  });
  it('giữ chuỗi có số 0 đầu', () => {
    expect(buildPatch(base, { ...base, code: '0010' }, ['code'])).toEqual({ code: '0010' });
  });
});

describe('flattenErrors', () => {
  it('làm phẳng lỗi lồng nhau theo path', () => {
    expect(
      flattenErrors({
        a: { type: 'x', message: 'A lỗi' },
        rows: [{ qty: { type: 'x', message: 'Q lỗi' } }] as never,
      }),
    ).toEqual([
      { name: 'a', message: 'A lỗi' },
      { name: 'rows.0.qty', message: 'Q lỗi' },
    ]);
  });
});
