import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setLanguage } from '../platform/i18n';
import { readPreferences } from '../platform/preferences';
import { polyfillDom, setupShellI18n, ShellHarness, stubViewport } from './testkit';

beforeAll(polyfillDom);
beforeEach(async () => {
  localStorage.clear();
  setupShellI18n();
  await setLanguage('vi');
  stubViewport(1440);
});

describe('AppShell', () => {
  it('landmark header/nav/main, skip link đưa focus vào main, main không max-width (SH-06)', async () => {
    const user = userEvent.setup();
    render(<ShellHarness path="/users" />);
    const main = await screen.findByRole('main');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Điều hướng chính' })).toBeInTheDocument();
    expect(main.className).not.toMatch(/max-w/);
    expect(await within(main).findByText('Trang người dùng')).toBeInTheDocument();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Bỏ qua điều hướng' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(main).toHaveFocus();
  });

  it('document.title theo trang, tiền tố và ngôn ngữ', async () => {
    render(<ShellHarness path="/users" titlePrefix="[DEV] " />);
    await screen.findByRole('main');
    expect(document.title).toBe('[DEV] Người dùng – EAF');
    await setLanguage('en');
    await screen.findByRole('link', { name: 'Users' });
    expect(document.title).toBe('[DEV] Users – EAF');
  });

  it('breadcrumb theo breadcrumbKey của route, nằm trong main (V2)', async () => {
    render(<ShellHarness path="/settings/audit" />);
    const bc = await screen.findByRole('navigation', { name: 'Đường dẫn trang' });
    expect(within(bc).getByText('Nhật ký kiểm tra')).toBeInTheDocument();
    expect(within(bc).getByRole('link', { name: 'Trang chủ' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('main')).toContainElement(bc);
  });

  it('footer có phiên bản; nút tìm kiếm ở header mở bảng lệnh', async () => {
    const user = userEvent.setup();
    render(<ShellHarness path="/" version="2.0.0" />);
    expect(await screen.findByRole('contentinfo')).toHaveTextContent('v2.0.0');
    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    expect(await screen.findByRole('combobox', { name: 'Đi tới trang' })).toBeInTheDocument();
  });

  it('đường dẫn lạ: NotFound và title không có tên trang cũ', async () => {
    render(<ShellHarness path="/khong-co" />);
    expect(await screen.findByText('Không tìm thấy trang.')).toBeInTheDocument();
    expect(document.title).toBe('Không tìm thấy – EAF');
  });

  it('MockBadge theo prop', async () => {
    render(<ShellHarness showMockBadge />);
    expect(await screen.findByText('MOCK DATA')).toBeInTheDocument();
  });

  it('desktop: thu gọn/mở rộng và lưu preference', async () => {
    const user = userEvent.setup();
    render(<ShellHarness />);
    await user.click(await screen.findByRole('button', { name: 'Thu gọn thanh điều hướng' }));
    expect(readPreferences().sidebarCollapsed).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Mở rộng thanh điều hướng' }).closest('.w-16'),
    ).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Mở rộng thanh điều hướng' }));
    expect(readPreferences().sidebarCollapsed).toBe(false);
  });

  it('desktop: đọc preference đã lưu', async () => {
    localStorage.setItem(
      'eaf.prefs',
      JSON.stringify({ v: 1, theme: 'system', language: 'vi', sidebarCollapsed: true }),
    );
    render(<ShellHarness />);
    expect(
      await screen.findByRole('button', { name: 'Mở rộng thanh điều hướng' }),
    ).toBeInTheDocument();
  });

  it('tablet: mặc định thu gọn, không có nút đổi, không có nút menu', async () => {
    stubViewport(1000);
    render(<ShellHarness />);
    expect(await screen.findByRole('link', { name: 'Người dùng' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /thanh điều hướng/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mở menu điều hướng' })).not.toBeInTheDocument();
    expect(document.querySelector('.w-16')).not.toBeNull();
  });

  it('mobile: overlay mở bằng nút menu, Escape đóng và trả focus', async () => {
    stubViewport(390);
    const user = userEvent.setup();
    render(<ShellHarness />);
    const open = await screen.findByRole('button', { name: 'Mở menu điều hướng' });
    expect(screen.queryByRole('navigation', { name: 'Điều hướng chính' })).not.toBeInTheDocument();
    await user.click(open);
    const dialog = await screen.findByRole('dialog', { name: 'Menu điều hướng' });
    expect(within(dialog).getByRole('link', { name: 'Người dùng' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(open).toHaveFocus();
  });

  it('mobile: chọn mục thì điều hướng và đóng overlay', async () => {
    stubViewport(390);
    const user = userEvent.setup();
    render(<ShellHarness />);
    await user.click(await screen.findByRole('button', { name: 'Mở menu điều hướng' }));
    await user.click(await screen.findByRole('link', { name: 'Người dùng' }));
    expect(await screen.findByText('Trang người dùng')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
