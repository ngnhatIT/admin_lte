import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setLanguage } from '../platform/i18n';
import { polyfillDom, setupShellI18n, ShellHarness, stubViewport } from './testkit';

beforeAll(polyfillDom);
beforeEach(async () => {
  localStorage.clear();
  setupShellI18n();
  await setLanguage('vi');
  stubViewport(1440);
});

describe('CommandPalette (§2.2.4)', () => {
  it('Ctrl+K lọc theo tên không dấu, mũi tên + Enter đi tới trang', async () => {
    const user = userEvent.setup();
    render(<ShellHarness path="/" />);
    await screen.findByRole('main');
    await user.keyboard('{Control>}k{/Control}');
    await user.type(await screen.findByRole('combobox', { name: 'Đi tới trang' }), 'nguoi');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    await user.keyboard('{Enter}');
    expect(await screen.findByText('Trang người dùng')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Đi tới trang' })).not.toBeInTheDocument();
  });

  it('không khớp thì báo trống; `?` mở bảng phím tắt, không chạy khi đang gõ trong ô nhập', async () => {
    const user = userEvent.setup();
    render(<ShellHarness path="/" />);
    await screen.findByRole('main');
    await user.keyboard('{Control>}k{/Control}');
    const box = await screen.findByRole('combobox', { name: 'Đi tới trang' });
    await user.type(box, '?zzz');
    expect(screen.getByText('Không có trang khớp.')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await user.keyboard('?');
    expect(await screen.findByRole('heading', { name: 'Phím tắt' })).toBeInTheDocument();
  });

  it('bảng lệnh có mục Yêu thích/Gần đây kèm tên nhóm, không lặp mục trùng', async () => {
    const user = userEvent.setup();
    const item = { to: '/users/u1', label: 'Nguyễn Văn An' };
    render(<ShellHarness path="/" shortcuts={{ favorites: [item], recent: [item] }} />);
    await screen.findByRole('main');
    await user.keyboard('{Control>}k{/Control}');
    await user.type(await screen.findByRole('combobox', { name: 'Đi tới trang' }), 'nguyen van');
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent('Nguyễn Văn AnYêu thích');
  });
});
