import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { EmptyState } from './EmptyState';

it('phân biệt empty và no-results, không có icon', () => {
  const { container, rerender } = render(
    <EmptyState variant="empty" title="Chưa có người dùng nào." />,
  );
  expect(screen.getByText('Chưa có người dùng nào.')).toBeVisible();
  expect(container.firstElementChild).toHaveAttribute('data-variant', 'empty');
  rerender(
    <EmptyState
      variant="no-results"
      title="Không có kết quả phù hợp với bộ lọc."
      action={<button>Xóa bộ lọc</button>}
    />,
  );
  expect(container.firstElementChild).toHaveAttribute('data-variant', 'no-results');
  expect(screen.getByRole('button', { name: 'Xóa bộ lọc' })).toBeVisible();
  expect(container.querySelector('svg')).toBeNull();
});
