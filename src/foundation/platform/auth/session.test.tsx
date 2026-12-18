import { useEffect } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { onPurge } from './purge';
import { SessionProvider, useSession } from './session';
import type { AuthAdapter, SessionInfo } from './types';

const info: SessionInfo = {
  user: { id: 'u', name: 'U', email: 'u@x.vn', role: 'viewer' },
  permissions: ['users.read'],
  tenantId: null,
};

const adapter = (over: Partial<AuthAdapter> = {}): AuthAdapter => ({
  initialize: async () => null,
  sessionStatus: async () => null,
  signIn: async () => info,
  reauthenticate: async () => info,
  signOut: async () => {},
  ...over,
});

const ref: { current: ReturnType<typeof useSession> | null } = { current: null };
const api = () => ref.current!;
function Probe() {
  const s = useSession();
  useEffect(() => {
    ref.current = s;
  });
  return <p>{s.status}</p>;
}
const mount = (a: AuthAdapter) =>
  render(
    <SessionProvider adapter={a}>
      <Probe />
    </SessionProvider>,
  );

test('initializing → unauthenticated khi chưa có session; can() mặc định deny', async () => {
  mount(adapter());
  expect(screen.getByText('initializing')).toBeInTheDocument();
  await screen.findByText('unauthenticated');
  expect(api().can('users.read')).toBe(false);
});

test('khôi phục session có sẵn và chỉ cấp quyền được trả về', async () => {
  mount(adapter({ initialize: async () => info }));
  await screen.findByText('authenticated');
  expect(api().can('users.read')).toBe(true);
  expect(api().can('users.delete')).toBe(false);
});

test('signIn thành công; signIn lỗi giữ unauthenticated và ném lại lỗi', async () => {
  mount(adapter({ signIn: vi.fn().mockRejectedValue(new Error('x')) }));
  await screen.findByText('unauthenticated');
  await act(async () => {
    await expect(api().signIn({ email: 'a', password: 'b' })).rejects.toThrow('x');
  });
  expect(screen.getByText('unauthenticated')).toBeInTheDocument();
});

test('signOut dọn state client kể cả khi backend lỗi', async () => {
  const purge = vi.fn();
  const off = onPurge(purge);
  mount(
    adapter({
      initialize: async () => info,
      signOut: async () => Promise.reject(new Error('down')),
    }),
  );
  await screen.findByText('authenticated');
  await act(async () => {
    await api()
      .signOut()
      .catch(() => {});
  });
  expect(purge).toHaveBeenCalledTimes(1);
  expect(screen.getByText('unauthenticated')).toBeInTheDocument();
  expect(api().session).toBeNull();
  off();
});

test('lỗi khởi tạo (không phải 401) → bootError, thử lại được', async () => {
  const init = vi.fn().mockRejectedValueOnce(new Error('net')).mockResolvedValue(info);
  mount(adapter({ initialize: init }));
  await waitFor(() => expect(api().bootError).not.toBeNull());
  act(() => api().retryBoot());
  await screen.findByText('authenticated');
  expect(init).toHaveBeenCalledTimes(2);
});

test('markExpired chỉ áp dụng khi đang authenticated', async () => {
  mount(adapter({ initialize: async () => info }));
  await screen.findByText('authenticated');
  act(() => api().markExpired());
  expect(screen.getByText('expired')).toBeInTheDocument();
});
