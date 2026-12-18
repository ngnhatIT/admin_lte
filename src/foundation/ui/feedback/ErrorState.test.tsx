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
