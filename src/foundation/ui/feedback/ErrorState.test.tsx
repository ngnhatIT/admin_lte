import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ErrorState } from './ErrorState';

it('error: role alert, mô tả, mã tham chiếu, actions', () => {
  render(
    <ErrorState
      title="Không tải được."
      description="Thử lại sau."
      reference="r-1"
      actions={<button>Thử lại</button>}
    />,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Không tải được.');
  expect(screen.getByText('r-1')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Thử lại' })).toBeVisible();
});

it('forbidden: không role alert, không mã tham chiếu', () => {
  render(<ErrorState variant="forbidden" title="Bạn không có quyền." />);
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByText('Bạn không có quyền.')).toBeVisible();
});

it('tiêu đề mặc định là đoạn văn; as="h1" thì là heading cấp 1 (trang 404/403/lỗi route)', () => {
  const { unmount } = render(<ErrorState title="Không tải được." />);
  expect(screen.queryByRole('heading')).toBeNull();
  unmount();
  render(<ErrorState as="h1" title="Không tìm thấy trang." />);
  expect(screen.getByRole('heading', { level: 1, name: 'Không tìm thấy trang.' })).toBeVisible();
});
