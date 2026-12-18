import { render, screen } from '@testing-library/react';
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
  it('landmark banner, breadcrumb, không có ô search (SH-02)', async () => {
    setup();
    expect(await screen.findByRole('banner')).toBeInTheDocument();
    expect(screen.getByText('Người dùng')).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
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
    setup();
    await user.click(await screen.findByRole('combobox', { name: 'Ngôn ngữ' }));
    await user.click(await screen.findByRole('option', { name: 'English' }));
    expect(getLanguage()).toBe('en');
    expect(await screen.findByRole('combobox', { name: 'Language' })).toBeInTheDocument();
    expect(screen.getByText('Users')).toBeInTheDocument();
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
});
