import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IconButton } from './IconButton';

describe('IconButton', () => {
  it('label là accessible name', () => {
    render(<IconButton label="Sửa" icon={<svg />} />);
    expect(screen.getByRole('button', { name: 'Sửa' })).toBeInTheDocument();
  });

  it('kích hoạt bằng bàn phím', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<IconButton label="Sửa" icon={<svg />} onClick={onClick} />);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('loading chặn click', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<IconButton label="Sửa" icon={<svg />} loading onClick={onClick} />);
    const btn = screen.getByRole('button', { name: 'Sửa' });
    expect(btn).toHaveAttribute('aria-busy', 'true');
    await user.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });
});
