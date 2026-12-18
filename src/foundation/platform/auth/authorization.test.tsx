import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { accessMode, actionState, Authorized } from './authorization';
import { SessionProvider, useSession } from './session';
import type { AuthAdapter, SessionInfo } from './types';

const can = (list: string[]) => (p: string) => list.includes(p);

test('PC-10: ẩn / disable kèm lý do / enabled', () => {
  expect(actionState(can([]), 'users.delete')).toEqual({ kind: 'hidden' });
  expect(
    actionState(can(['users.delete']), 'users.delete', { ok: false, reason: 'Đã bị khóa' }),
  ).toEqual({
    kind: 'disabled',
    reason: 'Đã bị khóa',
  });
  expect(actionState(can(['users.delete']), 'users.delete')).toEqual({ kind: 'enabled' });
  // Không có quyền thì điều kiện nghiệp vụ không được lộ ra
  expect(actionState(can([]), 'users.delete', { ok: false, reason: 'x' })).toEqual({
    kind: 'hidden',
  });
});

test('accessMode: none / read-only / edit', () => {
  expect(accessMode(can([]), 'users')).toBe('none');
  expect(accessMode(can(['users.read']), 'users')).toBe('read-only');
  expect(accessMode(can(['users.read', 'users.update']), 'users')).toBe('edit');
  expect(accessMode(can(['x.read', 'x.approve']), 'x', { write: 'approve' })).toBe('edit');
});

const info = (permissions: string[]): SessionInfo => ({
  user: { id: 'u', name: 'U', email: 'u@x.vn', role: 'viewer' },
  permissions,
  tenantId: null,
});
const adapter = (permissions: string[]): AuthAdapter => ({
  initialize: async () => info(permissions),
  sessionStatus: async () => info(permissions),
  signIn: async () => info(permissions),
  reauthenticate: async () => info(permissions),
  signOut: async () => {},
});

function Delete({ eligible }: { eligible: boolean }) {
  const { status } = useSession();
  if (status !== 'authenticated') return null;
  return (
    <>
      <p>sẵn sàng</p>
      <Authorized
        permission="users.delete"
        eligibility={{ ok: eligible, reason: 'Không thể xóa tài khoản đang đăng nhập.' }}
      >
        {({ disabled, describedBy }) => (
          <button disabled={disabled} aria-describedby={describedBy}>
            Xóa
          </button>
        )}
      </Authorized>
    </>
  );
}
const mount = (perms: string[], eligible = true) =>
  render(
    <SessionProvider adapter={adapter(perms)}>
      <Delete eligible={eligible} />
    </SessionProvider>,
  );

test('Authorized: Viewer không thấy nút; có quyền nhưng chưa đủ điều kiện thì disable và mô tả được', async () => {
  const a = mount(['users.read']);
  await screen.findByText('sẵn sàng');
  expect(screen.queryByRole('button', { name: 'Xóa' })).not.toBeInTheDocument();
  a.unmount();

  mount(['users.delete'], false);
  const btn = await screen.findByRole('button', { name: 'Xóa' });
  expect(btn).toBeDisabled();
  expect(btn).toHaveAccessibleDescription('Không thể xóa tài khoản đang đăng nhập.');
});
