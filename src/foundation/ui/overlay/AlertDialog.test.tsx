import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(cleanup);
import { AlertDialog } from './AlertDialog';

const setup = (props: Partial<React.ComponentProps<typeof AlertDialog>> = {}) => {
  const onConfirm = vi.fn();
  render(
    <AlertDialog
      title="Xóa người dùng này?"
      description="Không thể hoàn tác."
      confirmLabel="Xóa người dùng"
      tone="danger"
      onConfirm={onConfirm}
      trigger={<button>Xóa</button>}
      {...props}
    />,
  );
  return { onConfirm, user: userEvent.setup() };
};

describe('AlertDialog', () => {
  it('focus ban đầu vào nút Hủy', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Xóa' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hủy' })).toHaveFocus();
  });

  it('xác nhận gọi onConfirm và đóng', async () => {
    const { user, onConfirm } = setup();
    await user.click(screen.getByRole('button', { name: 'Xóa' }));
    await user.click(screen.getByRole('button', { name: 'Xóa người dùng' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('Hủy / Escape đóng và trả focus về trigger', async () => {
    const { user, onConfirm } = setup();
    const trigger = screen.getByRole('button', { name: 'Xóa' });
    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('confirmText: nút xác nhận chỉ bật khi nhập đúng', async () => {
    const { user, onConfirm } = setup({ confirmText: 'Nguyễn Văn An' });
    await user.click(screen.getByRole('button', { name: 'Xóa' }));
    const confirm = screen.getByRole('button', { name: 'Xóa người dùng' });
    expect(confirm).toBeDisabled();
    const input = screen.getByLabelText(/Nhập "Nguyễn Văn An"/);
    await user.type(input, 'Nguyễn Văn');
    expect(confirm).toBeDisabled();
    await user.type(input, ' An');
    expect(confirm).toBeEnabled();
    await user.clear(input);
    expect(confirm).toBeDisabled();
    await user.type(input, 'Nguyễn Văn An');
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('Ctrl+Enter xác nhận; còn thiếu chữ cần gõ thì không xác nhận', async () => {
    const { user, onConfirm } = setup({ confirmText: 'abc' });
    await user.click(screen.getByRole('button', { name: 'Xóa' }));
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(onConfirm).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText(/Nhập "abc"/), 'abc');
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('beforeClose chặn Escape', async () => {
    const { user } = setup({ beforeClose: () => false });
    await user.click(screen.getByRole('button', { name: 'Xóa' }));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });
});
