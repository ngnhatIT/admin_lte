import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Alert } from './Alert';

it('danger dùng role alert, info dùng status', () => {
  const { rerender } = render(<Alert tone="danger" title="Lỗi" />);
  expect(screen.getByRole('alert')).toHaveTextContent('Lỗi');
  rerender(<Alert tone="info" title="Tin" />);
  expect(screen.getByRole('status')).toHaveTextContent('Tin');
});

it('luôn có icon và viền status, không chỉ màu', () => {
  const { container } = render(<Alert tone="warning">Nội dung</Alert>);
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(screen.getByRole('alert')).toHaveClass('border-status-border-warning', 'border-l-4');
});

it('hiển thị actions và đóng được', async () => {
  const onClose = vi.fn();
  render(
    <Alert
      tone="info"
      actions={<button>Tải lại</button>}
      onClose={onClose}
      closeLabel="Đóng thông báo"
    />,
  );
  expect(screen.getByRole('button', { name: 'Tải lại' })).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Đóng thông báo' }));
  expect(onClose).toHaveBeenCalledOnce();
});
