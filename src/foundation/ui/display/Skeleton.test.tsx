import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Skeleton } from './Skeleton';
import { Spinner } from './Spinner';

it('Skeleton ẩn khỏi AT', () => {
  render(<Skeleton />);
  expect(screen.getByTestId('skeleton')).toHaveAttribute('aria-hidden', 'true');
});
it('Spinner có accessible name mặc định và tùy chỉnh', () => {
  const { rerender } = render(<Spinner />);
  expect(screen.getByRole('status', { name: 'Đang tải' })).toBeInTheDocument();
  rerender(<Spinner label="Loading" />);
  expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
});
