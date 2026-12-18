import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Checkbox } from './Checkbox';

describe('Checkbox', () => {
  it('Space bật/tắt, click label cũng được', async () => {
    const onCheckedChange = vi.fn();
    const user = userEvent.setup();
    render(<Checkbox label="Đồng ý" onCheckedChange={onCheckedChange} />);
    await user.tab();
    expect(screen.getByRole('checkbox', { name: 'Đồng ý' })).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByRole('checkbox')).toBeChecked();
    await user.click(screen.getByText('Đồng ý'));
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
  });

  it('indeterminate -> aria-checked mixed', () => {
    render(<Checkbox label="Tất cả" checked="indeterminate" />);
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'mixed');
  });

  it('error: aria-invalid + describedby', () => {
    render(<Checkbox label="Đồng ý" required helper="Gợi ý" error="Cần đồng ý" />);
    const cb = screen.getByRole('checkbox');
    expect(cb).toHaveAttribute('aria-invalid', 'true');
    expect(cb).toHaveAttribute('aria-required', 'true');
    expect(cb).toHaveAccessibleDescription('Gợi ý Cần đồng ý');
  });

  it('disabled không đổi được', async () => {
    const user = userEvent.setup();
    render(<Checkbox label="Đồng ý" disabled />);
    await user.click(screen.getByText('Đồng ý'));
    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });
});
