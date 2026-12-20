import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { apiConfig } from '@/foundation/platform/api';
import { initI18n } from '@/foundation/platform/i18n';
import { mockSession } from '@/mocks/handlers/common';
import { server } from '@/mocks/server';
import { App } from './App';
import { registerLocales } from './locales';

beforeAll(() => {
  window.matchMedia ??= ((q: string) => ({
    matches: false,
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  apiConfig.baseUrl = 'http://localhost/api';
  server.listen({ onUnhandledFrame: 'error' });
  initI18n();
  registerLocales();
});
beforeEach(() => mockSession.clear());
afterAll(() => server.close());

test('chưa đăng nhập → trang đăng nhập, không có shell', async () => {
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
  expect(screen.queryByRole('banner')).not.toBeInTheDocument();
});

test('sai mật khẩu → thông báo chung; đúng → shell; đăng xuất → quay lại đăng nhập', async () => {
  const user = userEvent.setup();
  render(<App />);
  await screen.findByRole('heading', { name: 'Đăng nhập' });
  await user.type(screen.getByLabelText(/Email/), 'admin@eaf-demo.vn');
  await user.type(screen.getByLabelText(/Mật khẩu/), 'sai');
  await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
  expect(await screen.findByText('Email hoặc mật khẩu không đúng.')).toBeInTheDocument();

  await user.clear(screen.getByLabelText(/Mật khẩu/));
  await user.type(screen.getByLabelText(/Mật khẩu/), 'demo');
  await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
  expect(await screen.findByRole('banner')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Quản trị viên' }));
  await user.click(await screen.findByRole('menuitem', { name: 'Đăng xuất' }));
  await waitFor(() =>
    expect(screen.getByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument(),
  );
  expect(mockSession.get()).toBeNull();
});

test('submit rỗng → lỗi theo field, không gọi API', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Đăng nhập' }));
  expect(screen.getByText('Vui lòng nhập email.')).toBeInTheDocument();
  expect(screen.getByText('Vui lòng nhập mật khẩu.')).toBeInTheDocument();
});
