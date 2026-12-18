import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RadioGroup } from './RadioGroup';

const options = [
  { value: 'a', label: 'Email' },
  { value: 'b', label: 'SMS' },
];

describe('RadioGroup', () => {
  it('group có tên từ label, mũi tên chuyển focus, Space chọn', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(
      <RadioGroup label="Kênh" options={options} defaultValue="a" onValueChange={onValueChange} />,
    );
    expect(screen.getByRole('radiogroup', { name: 'Kênh' })).toBeInTheDocument();
    await user.tab();
    expect(screen.getByRole('radio', { name: 'Email' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: 'SMS' })).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByRole('radio', { name: 'SMS' })).toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith('b');
  });

  it('click label chọn radio', async () => {
    const user = userEvent.setup();
    render(<RadioGroup label="Kênh" options={options} />);
    await user.click(screen.getByText('SMS'));
    expect(screen.getByRole('radio', { name: 'SMS' })).toBeChecked();
  });

  it('error: aria-invalid + describedby trên group', () => {
    render(<RadioGroup label="Kênh" options={options} required helper="Gợi ý" error="Hãy chọn" />);
    const g = screen.getByRole('radiogroup');
    expect(g).toHaveAttribute('aria-invalid', 'true');
    expect(g).toHaveAttribute('aria-required', 'true');
    expect(g).toHaveAccessibleDescription('Gợi ý Hãy chọn');
  });

  it('disabled', () => {
    render(<RadioGroup label="Kênh" options={options} disabled />);
    expect(screen.getByRole('radio', { name: 'Email' })).toBeDisabled();
  });
});
