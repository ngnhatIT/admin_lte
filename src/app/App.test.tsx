import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { apiConfig } from '@/foundation/platform/api';
import { initI18n } from '@/foundation/platform/i18n';
import { mockSession } from '@/mocks/handlers/common';
import { resetSimulation, setSimulation } from '@/mocks/simulation';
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
beforeEach(() => {
  mockSession.clear();
  resetSimulation();
  window.history.replaceState(null, '', '/');
});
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

test('quên mật khẩu: từ trang đăng nhập; email trống báo lỗi; gửi xong thông báo chung (PC-08)', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(await screen.findByRole('link', { name: 'Quên mật khẩu?' }));
  expect(await screen.findByRole('heading', { name: 'Quên mật khẩu' })).toBeInTheDocument();
  expect(window.location.pathname).toBe('/forgot-password');
  await user.click(screen.getByRole('button', { name: 'Gửi hướng dẫn' }));
  expect(screen.getByText('Vui lòng nhập email.')).toBeInTheDocument();
  await user.type(screen.getByLabelText(/Email/), 'khong-ton-tai@eaf-demo.vn');
  await user.click(screen.getByRole('button', { name: 'Gửi hướng dẫn' }));
  expect(await screen.findByText(/Nếu email tồn tại trong hệ thống/)).toBeInTheDocument();
  await user.click(screen.getByRole('link', { name: 'Quay lại đăng nhập' }));
  expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
});

test('quên mật khẩu: lỗi hệ thống → thông báo lỗi kèm mã tham chiếu, vẫn ở form', async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '/forgot-password');
  render(<App />);
  await user.type(await screen.findByLabelText(/Email/), 'admin@eaf-demo.vn');
  setSimulation({ error: 500 });
  await user.click(screen.getByRole('button', { name: 'Gửi hướng dẫn' }));
  expect(await screen.findByText(/Không thể gửi yêu cầu do lỗi hệ thống/)).toBeInTheDocument();
  expect(screen.getByText(/Mã tham chiếu:/)).toBeInTheDocument();
  expect(screen.queryByText(/Nếu email tồn tại/)).not.toBeInTheDocument();
});

test('khởi động gặp 503 → trang bảo trì; 500 → trang lỗi 500; cả hai có Thử lại', async () => {
  setSimulation({ error: 503, errorOn: 'read' });
  const { unmount } = render(<App />);
  expect(await screen.findByRole('heading', { name: 'Hệ thống đang bảo trì' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
  unmount();
  setSimulation({ error: 500, errorOn: 'read' });
  render(<App />);
  expect(
    await screen.findByRole('heading', { name: 'Không thể khởi động ứng dụng' }),
  ).toBeInTheDocument();
  expect(screen.getByText('500')).toBeInTheDocument();
  resetSimulation();
  await userEvent.setup().click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
});
