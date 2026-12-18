import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Input } from './Input';
import { Textarea } from './Textarea';

describe('Input', () => {
  it('label liên kết với input và nhập được', async () => {
    const user = userEvent.setup();
    render(<Input label="Họ tên" />);
    await user.type(screen.getByLabelText('Họ tên'), 'An');
    expect(screen.getByLabelText('Họ tên')).toHaveValue('An');
  });

  it('helper và error nằm trong aria-describedby, aria-invalid khi lỗi', () => {
    render(<Input label="Email" helper="Dùng email công ty" error="Email không hợp lệ" />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Dùng email công ty Email không hợp lệ');
  });

  it('không có aria-invalid khi không lỗi', () => {
    render(<Input label="Email" />);
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid');
  });

  it('required: asterisk ẩn khỏi AT + aria-required', () => {
    render(<Input label="Email" required />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(screen.getByText('*')).toHaveAttribute('aria-hidden', 'true');
  });

  it('required badge', () => {
    render(<Input label="氏名" required requiredMark="badge" />);
    expect(screen.getByText('必須')).toBeInTheDocument();
  });

  it('read-only focus được nhưng không sửa; disabled không focus', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Input label="A" readOnly defaultValue="x" />
        <Input label="B" disabled defaultValue="y" />
      </>,
    );
    await user.tab();
    expect(screen.getByLabelText('A')).toHaveFocus();
    await user.keyboard('zz');
    expect(screen.getByLabelText('A')).toHaveValue('x');
    expect(screen.getByLabelText('B')).toBeDisabled();
  });
});

describe('Textarea', () => {
  it('label, describedby, invalid', async () => {
    const user = userEvent.setup();
    render(<Textarea label="Ghi chú" helper="Tối đa 500" error="Quá ngắn" />);
    const ta = screen.getByLabelText('Ghi chú');
    expect(ta).toHaveAttribute('aria-invalid', 'true');
    expect(ta).toHaveAccessibleDescription('Tối đa 500 Quá ngắn');
    await user.type(ta, 'ab');
    expect(ta).toHaveValue('ab');
  });
});
