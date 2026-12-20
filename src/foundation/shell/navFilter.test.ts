import { describe, expect, it } from 'vitest';
import type { NavNode, NavSection } from '../platform/registry';
import { filterNav, normalize } from './navFilter';

const node = (id: string, children: NavNode[] = []): NavNode => ({
  id,
  namespace: 't',
  labelKey: id,
  to: children.length ? undefined : `/${id}`,
  children,
});
const sections: NavSection[] = [
  { group: 'business', items: [node('Người dùng'), node('Sản phẩm')] },
  { group: 'administration', items: [node('Cài đặt', [node('Chung'), node('Nhật ký kiểm tra')])] },
];
const label = (n: NavNode) => n.labelKey;
const ids = (s: NavSection[]): unknown =>
  s.map((x) =>
    x.items.map(function f(n: NavNode): unknown {
      return n.children.length ? [n.id, n.children.map(f)] : n.id;
    }),
  );

describe('normalize', () => {
  it('bỏ dấu, đ thành d, chữ thường', () => {
    expect(normalize('Người dùng')).toBe('nguoi dung');
    expect(normalize('Đơn')).toBe('don');
    expect(normalize('ユーザー')).toBe('ユーザー');
  });
});

describe('filterNav', () => {
  it('query rỗng giữ nguyên', () => {
    expect(filterNav(sections, '  ', label)).toBe(sections);
  });
  it('giữ mục khớp, bỏ section rỗng', () => {
    expect(ids(filterNav(sections, 'nguoi', label))).toEqual([['Người dùng']]);
  });
  it('con khớp thì giữ cha kèm đúng con đó', () => {
    expect(ids(filterNav(sections, 'kiem tra', label))).toEqual([
      [['Cài đặt', ['Nhật ký kiểm tra']]],
    ]);
  });
  it('cha khớp thì giữ cả nhánh', () => {
    expect(ids(filterNav(sections, 'cai dat', label))).toEqual([
      [['Cài đặt', ['Chung', 'Nhật ký kiểm tra']]],
    ]);
  });
});
