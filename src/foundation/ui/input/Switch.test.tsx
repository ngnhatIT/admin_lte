import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Switch } from './Switch';

describe('Switch', () => {
  it('Space bật/tắt, role switch', async () => {
    const user = userEvent.setup();
    render(<Switch label="Kích hoạt" helper="Gợi ý" />);
    const sw = screen.getByRole('switch', { name: 'Kích hoạt' });
    expect(sw).toHaveAccessibleDescription('Gợi ý');
    await user.tab();
    expect(sw).toHaveFocus();
    await user.keyboard(' ');
    expect(sw).toBeChecked();
    await user.keyboard(' ');
    expect(sw).not.toBeChecked();
  });

  it('disabled', async () => {
    const user = userEvent.setup();
    render(<Switch label="Kích hoạt" disabled />);
    await user.click(screen.getByText('Kích hoạt'));
    expect(screen.getByRole('switch')).not.toBeChecked();
  });
});
