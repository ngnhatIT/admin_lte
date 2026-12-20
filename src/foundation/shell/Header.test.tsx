import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getTheme, setTheme } from '../design-system/theme';
import { getLanguage, setLanguage } from '../platform/i18n';
import { Header } from './Header';
import { polyfillDom, Routed, setupShellI18n, stubViewport } from './testkit';

beforeAll(() => {
  polyfillDom();
  stubViewport(1440);
});
beforeEach(async () => {
  localStorage.clear();
  setupShellI18n();
  await setLanguage('vi');
  setTheme('light');
});

const setup = (props = {}) =>
  render(
    <Routed handle={{ breadcrumb: { namespace: 'demo', key: 'users' } }}>
      <Header {...props} />
    </Routed>,
  );

describe('Header', () => {
  it('landmark banner; breadcrumb không còn ở header (V2: nằm trong nội dung)', async () => {
    setup();
    expect(await screen.findByRole('banner')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Đường dẫn trang' })).not.toBeInTheDocument();
  });

  it('nút tìm kiếm gọi onOpenSearch (SH-02 v1.4)', async () => {
    let n = 0;
    const user = userEvent.setup();
    setup({ onOpenSearch: () => n++ });
    const btn = await screen.findByRole('button', { name: 'Tìm kiếm' });
    expect(btn).not.toHaveAttribute('aria-label');
    expect(btn).toHaveAttribute('aria-keyshortcuts', 'Control+K');
    await user.click(btn);
    expect(n).toBe(1);
  });

  it('toàn màn hình: ẩn khi trình duyệt không hỗ trợ, đổi nhãn theo fullscreenchange', async () => {
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: false });
    const { unmount } = setup();
    await screen.findByRole('banner');
    expect(screen.queryByRole('button', { name: 'Toàn màn hình' })).not.toBeInTheDocument();
    unmount();
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true });
    setup();
    expect(await screen.findByRole('button', { name: 'Toàn màn hình' })).toBeInTheDocument();
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      value: document.body,
    });
    act(() => {
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    expect(screen.getByRole('button', { name: 'Thoát toàn màn hình' })).toBeInTheDocument();
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null });
  });

  it('menu người dùng: Hồ sơ, Cài đặt, Đăng xuất', async () => {
    let out = 0;
    const user = userEvent.setup();
    setup({ user: { name: 'Quản trị viên' }, onSignOut: () => out++ });
    const trigger = await screen.findByRole('button', { name: 'Quản trị viên' });
    // WCAG 2.5.3: tên lấy từ chữ hiển thị, không aria-label riêng.
    expect(trigger).not.toHaveAttribute('aria-label');
    await user.click(trigger);
    const menu = await screen.findByRole('menu');
    expect(within(menu).getByRole('menuitem', { name: 'Hồ sơ' })).toHaveAttribute(
      'href',
      '/account',
    );
    expect(within(menu).getByRole('menuitem', { name: 'Cài đặt' })).toHaveAttribute(
      'href',
      '/settings',
    );
    await user.click(within(menu).getByRole('menuitem', { name: 'Đăng xuất' }));
    expect(out).toBe(1);
  });

  it('R4: ẩn mục Cài đặt khi showSettings=false', async () => {
    const user = userEvent.setup();
    setup({ user: { name: 'Quản trị viên' }, onSignOut: () => {}, showSettings: false });
    await user.click(await screen.findByRole('button', { name: 'Quản trị viên' }));
    const menu = await screen.findByRole('menu');
    expect(within(menu).queryByRole('menuitem', { name: 'Cài đặt' })).not.toBeInTheDocument();
  });

  it('MockBadge chỉ hiện khi showMockBadge', async () => {
    const { unmount } = setup();
    await screen.findByRole('banner');
    expect(screen.queryByText('MOCK DATA')).not.toBeInTheDocument();
    unmount();
    setup({ showMockBadge: true });
    expect(await screen.findByText('MOCK DATA')).toBeInTheDocument();
  });

  it('nút menu chỉ có khi truyền onOpenMenu', async () => {
    let opened = 0;
    const user = userEvent.setup();
    setup({ onOpenMenu: () => opened++ });
    await user.click(await screen.findByRole('button', { name: 'Mở menu điều hướng' }));
    expect(opened).toBe(1);
  });

  it('đổi ngôn ngữ đổi nhãn', async () => {
    const user = userEvent.setup();
    setup({ onOpenSearch: () => {} });
    await user.click(await screen.findByRole('combobox', { name: 'Ngôn ngữ' }));
    await user.click(await screen.findByRole('option', { name: 'English' }));
    expect(getLanguage()).toBe('en');
    expect(await screen.findByRole('combobox', { name: 'Language' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
  });

  it('nút theme vòng light → dark → system → light, nhãn báo trạng thái', async () => {
    const user = userEvent.setup();
    setup();
    const btn = await screen.findByRole('button', { name: 'Giao diện: Sáng. Chuyển sang Tối' });
    await user.click(btn);
    expect(getTheme()).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    await user.click(
      screen.getByRole('button', { name: 'Giao diện: Tối. Chuyển sang Theo hệ thống' }),
    );
    expect(getTheme()).toBe('system');
    await user.click(
      screen.getByRole('button', { name: 'Giao diện: Theo hệ thống. Chuyển sang Sáng' }),
    );
    expect(getTheme()).toBe('light');
  });

  it('có onSearch: ô nhập gửi từ khóa đã cắt khoảng trắng khi Enter; rỗng thì không gửi; actions hiện trên header', async () => {
    const user = userEvent.setup();
    const got: string[] = [];
    setup({ onSearch: (q: string) => got.push(q), actions: <button type="button">Chuông</button> });
    const box = await screen.findByRole('textbox', { name: 'Tìm trong hệ thống' });
    await user.type(box, '   {Enter}');
    expect(got).toEqual([]);
    await user.type(box, '  Nguyễn {Enter}');
    expect(got).toEqual(['Nguyễn']);
    expect(
      within(screen.getByRole('banner')).getByRole('button', { name: 'Chuông' }),
    ).toBeVisible();
  });
});
