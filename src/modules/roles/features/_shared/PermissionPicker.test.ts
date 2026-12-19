import { describe, expect, it } from 'vitest';
import { togglePermission } from './PermissionPicker';

describe('togglePermission', () => {
  it('quyền khác read kéo theo read của cùng resource', () => {
    expect(togglePermission([], 'products.update', true).sort()).toEqual([
      'products.read',
      'products.update',
    ]);
  });
  it('bỏ read thì bỏ cả nhóm, giữ resource khác', () => {
    expect(
      togglePermission(['products.read', 'products.update', 'users.read'], 'products.read', false),
    ).toEqual(['users.read']);
  });
  it('bỏ một quyền không phải read giữ nguyên read', () => {
    expect(
      togglePermission(['products.read', 'products.update'], 'products.update', false),
    ).toEqual(['products.read']);
  });
});
