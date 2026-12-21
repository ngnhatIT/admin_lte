// Đợt 2, P0-6: lỗi tải chunk/render của route hiện ở vùng nội dung kèm mã tham chiếu, shell còn nguyên.
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router';
import { beforeAll, expect, test, vi } from 'vitest';
import { addModuleResources, initI18n } from '../platform/i18n';
import { shellLocales } from './locales';
import { RouteError } from './RouteError';

beforeAll(() => {
  initI18n();
  addModuleResources('shell', shellLocales);
});

test('route con lỗi tải chunk → RouteError trong vùng nội dung, header còn, có mã tham chiếu và nút tải lại', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const router = createMemoryRouter(
    [
      {
        errorElement: <RouteError fullPage />,
        element: (
          <div>
            <header>Shell</header>
            <Outlet />
          </div>
        ),
        // Cùng cấu trúc với App.tsx: route bọc không path giữ errorElement, vì react-router 8.5 không vẽ
        // errorElement của chính route có `lazy` bị lỗi, nên route lazy không khai errorElement riêng.
        children: [
          {
            errorElement: <RouteError />,
            children: [
              {
                path: '/x',
                lazy: () =>
                  Promise.reject(new Error('Failed to fetch dynamically imported module')),
              },
            ],
          },
        ],
      },
    ],
    { initialEntries: ['/x'] },
  );
  render(<RouterProvider router={router} />);
  expect(await screen.findByText('Không tải được trang này.')).toBeInTheDocument();
  expect(screen.getByText('Shell')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Tải lại trang' })).toBeInTheDocument();
  expect(screen.getByText(/Mã tham chiếu/)).toBeInTheDocument();
});
