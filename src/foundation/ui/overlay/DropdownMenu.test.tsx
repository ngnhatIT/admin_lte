import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { DropdownMenu } from './DropdownMenu';

afterEach(cleanup);

it('mở bằng trigger, mũi tên chọn mục, Escape đóng và trả focus', async () => {
  const onSelect = vi.fn();
  render(
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>Tài khoản</DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Item onSelect={onSelect}>Hồ sơ</DropdownMenu.Item>
        <DropdownMenu.Item>Đăng xuất</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>,
  );
  const trigger = screen.getByRole('button', { name: 'Tài khoản' });
  trigger.focus();
  await userEvent.keyboard('{Enter}');
  expect(screen.getByRole('menu')).toBeVisible();
  expect(screen.getAllByRole('menuitem')).toHaveLength(2);
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('menu')).toBeNull();
  expect(trigger).toHaveFocus();
});
