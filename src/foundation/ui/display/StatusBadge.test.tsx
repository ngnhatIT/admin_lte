import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from './StatusBadge';

describe('StatusBadge', () => {
  it('luôn có chữ', () => {
    render(<StatusBadge tone="danger">Đã khóa</StatusBadge>);
    expect(screen.getByText('Đã khóa')).toBeVisible();
  });
  it('tone status có icon, neutral thì không', () => {
    const { container, rerender } = render(<StatusBadge tone="success">A</StatusBadge>);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    rerender(<StatusBadge>A</StatusBadge>);
    expect(container.querySelector('svg')).toBeNull();
  });
});
