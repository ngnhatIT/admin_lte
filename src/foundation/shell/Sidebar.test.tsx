import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildRegistry } from '../platform/registry';
import { Sidebar } from './Sidebar';
import { allowAll, demoManifests, setupShellI18n } from './testkit';

const navigation = buildRegistry(demoManifests, allowAll).navigation;
beforeAll(setupShellI18n);

const setup = (path: string, collapsed = false, onToggle?: () => void) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Sidebar navigation={navigation} collapsed={collapsed} onToggleCollapsed={onToggle} />
    </MemoryRouter>,
  );

describe('Sidebar', () => {
  it('có landmark nav, nhóm theo group, nhãn theo namespace của module', () => {
    setup('/');
    const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' });
    expect(
      within(nav)
        .getAllByRole('group')
        .map((g) => g.getAttribute('aria-label')),
    ).toEqual(['Không gian làm việc', 'Nghiệp vụ', 'Quản trị']);
    expect(within(nav).getByRole('link', { name: 'Người dùng' })).toHaveAttribute('href', '/users');
  });

  it('active theo URL bằng aria-current; "/" chỉ active ở trang chủ', () => {
    setup('/users');
    expect(screen.getByRole('link', { name: 'Người dùng' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Tổng quan' })).not.toHaveAttribute('aria-current');
  });

  it('cấp con: mở sẵn khi URL nằm trong nhánh, bấm nút đóng/mở với aria-expanded', async () => {
    const user = userEvent.setup();
    setup('/settings/audit');
    const parent = screen.getByRole('button', { name: 'Cài đặt' });
    expect(parent).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Nhật ký kiểm tra' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await user.click(parent);
    expect(parent).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Chung' })).not.toBeInTheDocument();
    parent.focus();
    await user.keyboard('{Enter}');
    expect(parent).toHaveAttribute('aria-expanded', 'true');
  });

  it('collapsed: vẫn có accessible name, tooltip khi focus, mục cha mở flyout bằng bàn phím', async () => {
    const user = userEvent.setup();
    setup('/', true);
    expect(screen.getByRole('link', { name: 'Người dùng' })).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    await user.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Tổng quan');
    const parent = screen.getByRole('button', { name: 'Cài đặt' });
    expect(parent).toHaveAttribute('aria-haspopup', 'menu');
    parent.focus();
    await user.keyboard('{Enter}');
    const menu = await screen.findByRole('menu');
    expect(within(menu).getByRole('menuitem', { name: 'Nhật ký kiểm tra' })).toHaveAttribute(
      'href',
      '/settings/audit',
    );
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(parent).toHaveFocus();
  });

  it('expanded: tooltip chỉ hiện khi nhãn bị cắt (UX-07)', async () => {
    const user = userEvent.setup();
    setup('/');
    const long = screen.getByRole('link', { name: /Đơn đặt hàng/ });
    await user.hover(screen.getByRole('link', { name: 'Người dùng' }));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    Object.defineProperty(long.querySelector('[data-truncate]')!, 'scrollWidth', {
      configurable: true,
      value: 999,
    });
    await user.hover(long);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(/Đơn đặt hàng/);
  });

  it('nút thu gọn gọi onToggleCollapsed; đủ nhãn theo trạng thái', async () => {
    const user = userEvent.setup();
    let n = 0;
    const { unmount } = setup('/', false, () => n++);
    await user.click(screen.getByRole('button', { name: 'Thu gọn thanh điều hướng' }));
    expect(n).toBe(1);
    unmount();
    setup('/', true, () => {});
    expect(screen.getByRole('button', { name: 'Mở rộng thanh điều hướng' })).toBeInTheDocument();
  });

  it('lọc menu không dấu; nhóm cha có con khớp tự mở; không khớp thì báo; Escape xóa', async () => {
    const user = userEvent.setup();
    setup('/');
    const box = screen.getByRole('searchbox', { name: 'Lọc menu' });
    await user.type(box, 'nguoi');
    expect(screen.getAllByRole('link').map((l) => l.textContent)).toEqual(['Người dùng']);
    await user.clear(box);
    await user.type(box, 'kiem tra');
    expect(screen.getByRole('button', { name: 'Cài đặt' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('link', { name: 'Nhật ký kiểm tra' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Chung' })).not.toBeInTheDocument();
    await user.clear(box);
    await user.type(box, 'zzz');
    expect(screen.getByText('Không tìm thấy mục')).toBeVisible();
    await user.keyboard('{Escape}');
    expect(box).toHaveValue('');
    expect(screen.getByRole('link', { name: 'Người dùng' })).toBeVisible();
  });

  it('khối người dùng là link tới hồ sơ với đủ tên; không còn nút đăng xuất', () => {
    const name = 'Nguyễn Thị Quỳnh Như Phương Thảo Trần Hoàng Bảo Ngọc Lan Anh';
    render(
      <MemoryRouter>
        <Sidebar navigation={navigation} collapsed={false} user={{ name }} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name })).toHaveAttribute('href', '/account');
    expect(screen.queryByRole('button', { name: 'Đăng xuất' })).not.toBeInTheDocument();
  });

  it('Yêu thích/Gần đây: hiện nhóm có mục, ẩn nhóm rỗng, lọc theo ô lọc, ẩn khi thu gọn', async () => {
    const user = userEvent.setup();
    const shortcuts = {
      favorites: [{ to: '/users/u1', label: 'Nguyễn Văn An' }],
      recent: [],
    };
    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <Sidebar navigation={navigation} collapsed={false} shortcuts={shortcuts} />
      </MemoryRouter>,
    );
    const fav = screen.getByRole('group', { name: 'Yêu thích' });
    expect(within(fav).getByRole('link', { name: 'Nguyễn Văn An' })).toHaveAttribute(
      'href',
      '/users/u1',
    );
    expect(screen.queryByRole('group', { name: 'Gần đây' })).not.toBeInTheDocument();
    await user.type(screen.getByRole('searchbox', { name: 'Lọc menu' }), 'zzz');
    expect(screen.queryByRole('group', { name: 'Yêu thích' })).not.toBeInTheDocument();
    unmount();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Sidebar navigation={navigation} collapsed shortcuts={shortcuts} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('group', { name: 'Yêu thích' })).not.toBeInTheDocument();
  });
});
