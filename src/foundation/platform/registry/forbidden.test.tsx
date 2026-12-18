import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeAll, expect, test } from 'vitest';
import { initI18n, addModuleResources } from '../i18n';
import { Forbidden, shellLocales } from '../../shell';
import { buildRegistry } from './build';
import type { ModuleManifest } from './types';

const page = (text: string) => async () => ({ default: () => <p>{text}</p> });
const users: ModuleManifest = {
  id: 'users',
  version: '1',
  namespace: 'users',
  labelKey: 'title',
  permissions: ['users.read', 'users.update'],
  routes: [
    { path: '/users', lazy: page('Danh sách'), permission: 'users.read' },
    { path: '/users/:id/edit', lazy: page('Form sửa'), permission: 'users.update' },
  ],
  navigation: [
    { id: 'users', labelKey: 'title', to: '/users', group: 'business', permission: 'users.read' },
  ],
};

beforeAll(() => {
  initI18n();
  addModuleResources('shell', shellLocales);
});

function visit(perms: string[], url: string, opts: { conceal?: boolean } = {}) {
  const reg = buildRegistry(
    [users],
    { can: (p) => perms.includes(p), isFeatureEnabled: () => true },
    { forbidden: Forbidden, concealForbidden: opts.conceal },
  );
  const router = createMemoryRouter([...reg.routes, { path: '*', element: <p>404</p> }], {
    initialEntries: [url],
  });
  render(<RouterProvider router={router} />);
  return reg;
}

test('AC-02 (mock): Viewer vào thẳng URL sửa → Forbidden; menu vẫn có Users vì có users.read', async () => {
  const reg = visit(['users.read'], '/users/5/edit');
  expect(await screen.findByText('Bạn không có quyền truy cập trang này.')).toBeInTheDocument();
  expect(screen.queryByText('Form sửa')).not.toBeInTheDocument();
  expect(reg.navigation.flatMap((s) => s.items).map((n) => n.id)).toEqual(['users']);
});

test('có quyền sửa → vào được form', async () => {
  visit(['users.read', 'users.update'], '/users/5/edit');
  expect(await screen.findByText('Form sửa')).toBeInTheDocument();
});

test('không có quyền đọc → Forbidden cho danh sách, menu ẩn', async () => {
  const reg = visit([], '/users');
  expect(await screen.findByText('Bạn không có quyền truy cập trang này.')).toBeInTheDocument();
  expect(reg.navigation).toEqual([]);
});

test('chính sách che giấu tồn tại → 404 thay vì Forbidden', async () => {
  visit(['users.read'], '/users/5/edit', { conceal: true });
  expect(await screen.findByText('404')).toBeInTheDocument();
});

test('module bị tắt feature → không có route lẫn Forbidden (nhất quán, PC-17)', async () => {
  const reg = buildRegistry(
    [{ ...users, features: ['beta'] }],
    { can: () => true, isFeatureEnabled: () => false },
    { forbidden: Forbidden },
  );
  expect(reg.routes).toEqual([]);
});
