import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, expect, it, vi } from 'vitest';
import { addModuleResources, i18n, initI18n } from '../../platform/i18n';
import { gridLocales } from './locales';
import { ViewsMenu } from './ViewsMenu';

beforeAll(async () => {
  initI18n();
  addModuleResources('grid', gridLocales);
  await i18n.changeLanguage('en');
});

const open = async (onSave: (name: string) => boolean) => {
  const user = userEvent.setup();
  render(
    <>
      <ViewsMenu views={[]} onApply={vi.fn()} onSave={onSave} onDelete={vi.fn()} />
      <button type="button">Outside</button>
    </>,
  );
  await user.click(screen.getByRole('button', { name: 'Views' }));
  return user;
};

it('onSave trả false: báo lỗi tại ô tên, giữ tên đã gõ; gõ lại thì hết lỗi', async () => {
  const user = await open(() => false);
  const name = screen.getByRole('textbox', { name: 'View name' });
  await user.type(name, 'Mine{Enter}');
  expect(screen.getByText('The view was not saved. Check the name and try again.')).toBeVisible();
  expect(name).toHaveValue('Mine');
  expect(name).toHaveAttribute('aria-invalid', 'true');
  await user.type(name, '2');
  expect(screen.queryByText('The view was not saved. Check the name and try again.')).toBeNull();
});

it('onSave trả true: xóa ô tên, không báo lỗi', async () => {
  const onSave = vi.fn(() => true);
  const user = await open(onSave);
  const name = screen.getByRole('textbox', { name: 'View name' });
  await user.type(name, 'Mine{Enter}');
  expect(onSave).toHaveBeenCalledWith('Mine');
  expect(name).toHaveValue('');
  expect(name).not.toHaveAttribute('aria-invalid');
});

it('Tab ra khỏi menu thì panel đóng', async () => {
  const user = await open(() => true);
  expect(screen.getByRole('group', { name: 'Views' })).toBeInTheDocument();
  // Trigger → ô tên → (nút lưu đang disabled) → nút ngoài menu.
  await user.tab();
  await user.tab();
  expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();
  expect(screen.queryByRole('group', { name: 'Views' })).toBeNull();
});
