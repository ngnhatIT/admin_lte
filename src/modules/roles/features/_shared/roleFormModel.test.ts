import { describe, expect, it } from 'vitest';
import type { Role } from '../../api/types';
import { isRoleApplied } from './roleFormModel';

const role: Role = {
  id: 'custom-1',
  name: 'Kho',
  system: false,
  description: null,
  permissions: ['products.read', 'overview.read'],
  userCount: 0,
  createdAt: '2026-01-01T00:00:00+07:00',
  updatedAt: '2026-01-01T00:00:00+07:00',
  version: '1',
};

describe('Roles: Kiểm tra lại (P0-3)', () => {
  it('khớp khi quyền cùng tập dù thứ tự khác, tên có khoảng trắng thừa', () => {
    expect(
      isRoleApplied(role, {
        name: ' Kho ',
        description: '',
        permissions: ['overview.read', 'products.read'],
      }),
    ).toBe(true);
  });
  it('không khớp khi mô tả hoặc quyền khác', () => {
    const v = { name: 'Kho', description: '', permissions: ['overview.read', 'products.read'] };
    expect(isRoleApplied(role, { ...v, description: 'mới' })).toBe(false);
    expect(isRoleApplied(role, { ...v, permissions: ['overview.read'] })).toBe(false);
  });
});
