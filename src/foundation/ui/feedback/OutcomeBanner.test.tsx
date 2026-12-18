import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { OutcomeBanner } from './OutcomeBanner';

it('hiện tiêu đề, mã tham chiếu, actions; không có nút Gửi lại', () => {
  render(
    <OutcomeBanner
      message="Chưa nhận phản hồi."
      reference="abc-123"
      actions={<button>Kiểm tra lại</button>}
    />,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Chưa xác định được kết quả');
  expect(screen.getByText('abc-123')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Kiểm tra lại' })).toBeVisible();
  expect(screen.queryByRole('button', { name: /gửi lại/i })).toBeNull();
});

it('sao chép mã tham chiếu và báo đã sao chép', async () => {
  const user = userEvent.setup();
  render(<OutcomeBanner message="m" reference="abc-123" />);
  await user.click(screen.getByRole('button', { name: 'Sao chép mã' }));
  expect(await navigator.clipboard.readText()).toBe('abc-123');
  expect(await screen.findByText('Đã sao chép')).toBeVisible();
});
