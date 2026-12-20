// Đợt 2, P0-5: router dựng một lần; đổi quyền chỉ đổi kết quả guard, không remount trang (draft còn).
import { useState } from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, test } from 'vitest';
import { buildRegistry } from './build';
import type { ModuleManifest } from './types';

let perms = new Set(['users.read', 'users.update']);
const listeners = new Set<() => void>();
const setPerms = (p: string[]) => {
  perms = new Set(p);
  listeners.forEach((l) => l());
};
const usePermitted = (p?: string) => {
  const [, tick] = useState(0);
  useState(() => {
    listeners.add(() => tick((n) => n + 1));
  });
  return !p || perms.has(p);
};

function Edit() {
  return <input aria-label="Tên" />;
}
const users: ModuleManifest = {
  id: 'users',
  version: '1',
  namespace: 'users',
  labelKey: 'title',
  permissions: ['users.read', 'users.update'],
  routes: [
    {
      path: '/users/:id/edit',
      lazy: async () => ({ default: Edit }),
      permission: 'users.update',
      tab: { kind: 'edit', idParam: 'id' },
    },
  ],
  navigation: [],
};

test('thu hồi quyền khi đang mở trang: hiện Forbidden, không dựng lại router; có lại quyền thì mở lại', async () => {
  const reg = buildRegistry(
    [users],
    { can: () => true, isFeatureEnabled: () => true },
    {
      forbidden: () => <p>Không có quyền</p>,
      guard: { usePermitted, isPermitted: (p) => !p || perms.has(p) },
    },
  );
  const router = createMemoryRouter(reg.routes, { initialEntries: ['/users/1/edit'] });
  render(<RouterProvider router={router} />);
  const input = await screen.findByLabelText('Tên');
  await userEvent.type(input, 'nháp');
  expect(input).toHaveValue('nháp');
  act(() => setPerms(['users.read'])); // đổi quyền: cùng một router
  expect(await screen.findByText('Không có quyền')).toBeInTheDocument();
  // handle: route bị từ chối không tạo tab (AC-11); có quyền lại thì có tab
  const handle = reg.routes[0]!.handle as { tab?: unknown };
  expect(handle.tab).toBeUndefined();
  act(() => setPerms(['users.read', 'users.update']));
  expect(handle.tab).toBeDefined();
  expect(await screen.findByLabelText('Tên')).toBeInTheDocument();
});
