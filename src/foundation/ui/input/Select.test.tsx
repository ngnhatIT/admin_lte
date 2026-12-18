import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Select } from './Select';

beforeAll(() => {
  // jsdom thiếu các API Radix Select cần
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.setPointerCapture ??= () => {};
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const options = [
  { value: 'a', label: 'Quản trị viên' },
  { value: 'b', label: 'Quản lý' },
];

describe('Select', () => {
  it('label, describedby, invalid trên trigger', () => {
    render(
      <Select label="Vai trò" options={options} helper="Chọn một" error="Bắt buộc" required />,
    );
    const trigger = screen.getByRole('combobox', { name: /Vai trò/ });
    expect(trigger).toHaveAttribute('aria-invalid', 'true');
    expect(trigger).toHaveAttribute('aria-required', 'true');
    expect(trigger).toHaveAccessibleDescription('Chọn một Bắt buộc');
  });

  it('mở bằng bàn phím và chọn option', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Select label="Vai trò" options={options} placeholder="Chọn" onValueChange={onValueChange} />,
    );
    await user.tab();
    await user.keyboard('{Enter}');
    await user.click(await screen.findByRole('option', { name: 'Quản lý' }));
    expect(onValueChange).toHaveBeenCalledWith('b');
    expect(screen.getByRole('combobox')).toHaveTextContent('Quản lý');
  });

  it('disabled', () => {
    render(<Select label="Vai trò" options={options} disabled />);
    expect(screen.getByRole('combobox')).toBeDisabled();
  });
});
