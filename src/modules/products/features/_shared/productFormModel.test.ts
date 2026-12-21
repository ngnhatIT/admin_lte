import { describe, expect, it } from 'vitest';
import type { Product } from '../../api/types';
import { isPatchApplied, toDuplicate, toForm, toRequest } from './productFormModel';

const product: Product = {
  id: 'p1',
  sku: '0000001234',
  name: 'Bàn phím',
  category: 'hardware',
  price: '128.450',
  stock: 7,
  status: 'active',
  unit: 'cái',
  description: null,
  createdAt: '2026-01-01T00:00:00+07:00',
  updatedAt: '2026-01-01T00:00:00+07:00',
  version: '1',
};

describe('Products: Kiểm tra lại (U5)', () => {
  it('tồn kho nhập "007" đã lưu thành 7 vẫn được coi là đã lưu', () => {
    const base = toForm({ ...product, stock: 3 });
    expect(isPatchApplied(base, { ...base, stock: '007' }, product)).toBe(true);
  });
  it('chưa lưu khi bản server vẫn giữ giá trị cũ', () => {
    const base = toForm({ ...product, stock: 3 });
    expect(isPatchApplied(base, { ...base, stock: '007' }, { ...product, stock: 3 })).toBe(false);
  });
  it('xóa tồn kho ("") khớp stock null', () => {
    const base = toForm(product);
    expect(isPatchApplied(base, { ...base, stock: '' }, { ...product, stock: null })).toBe(true);
  });
});

describe('Products: Nhân bản (FM-03)', () => {
  it('bỏ SKU, giữ các field còn lại; không mang id, version hay trường audit', () => {
    const d = toDuplicate({ ...product, description: 'Bàn phím cơ' });
    expect(d).toEqual({
      sku: '',
      name: 'Bàn phím',
      category: 'hardware',
      price: '128.450',
      stock: '7',
      status: 'active',
      unit: 'cái',
      description: 'Bàn phím cơ',
    });
    for (const k of ['id', 'version', 'createdAt', 'updatedAt'])
      expect(toRequest({ ...d, sku: '0000009999' })).not.toHaveProperty(k);
  });
  it('tồn kho null và mô tả null thành ô trống', () => {
    expect(toDuplicate({ ...product, stock: null })).toMatchObject({ stock: '', description: '' });
  });
});
