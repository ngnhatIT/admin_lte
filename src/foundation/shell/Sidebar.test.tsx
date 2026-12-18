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

  it('collapsed: vẫn có accessible name, nhãn cha trỏ tới mục con đầu tiên, tooltip khi focus', async () => {
    const user = userEvent.setup();
    setup('/', true);
    expect(screen.getByRole('link', { name: 'Người dùng' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cài đặt' })).toHaveAttribute('href', '/settings');
    await user.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Tổng quan');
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
});
