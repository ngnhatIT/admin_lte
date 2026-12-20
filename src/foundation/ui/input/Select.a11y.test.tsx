import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Select } from './Select';

// A3 (FM-11): Select phải nhận ref (để tóm tắt lỗi focus được) và hiện lỗi ở field.
describe('Select: ref và error', () => {
  it('chuyển ref tới trigger và gắn aria-invalid + lỗi', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Select
        ref={ref}
        label="Vai trò"
        error="Vai trò không hợp lệ"
        options={[{ value: 'a', label: 'A' }]}
      />,
    );
    const trigger = screen.getByRole('combobox', { name: /Vai trò/ });
    expect(ref.current).toBe(trigger);
    expect(trigger).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Vai trò không hợp lệ')).toBeInTheDocument();
    ref.current?.focus();
    expect(trigger).toHaveFocus();
  });
});
