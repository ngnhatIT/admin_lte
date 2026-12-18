import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(cleanup);
import { Dialog } from './Dialog';

function Harness({
  beforeClose,
  onOpenChange,
}: {
  beforeClose?: () => boolean;
  onOpenChange?: (o: boolean) => void;
}) {
  return (
    <Dialog
      title="Tiêu đề"
      description="Mô tả"
      beforeClose={beforeClose}
      onOpenChange={onOpenChange}
      trigger={<button>Mở</button>}
      footer={<button>Lưu</button>}
    >
      <input aria-label="Tên" />
    </Dialog>
  );
}

describe('Dialog', () => {
  it('mở bằng trigger, có title, nút đóng có label', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Mở' }));
    expect(screen.getByRole('dialog', { name: 'Tiêu đề' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Đóng' })).toBeInTheDocument();
  });

  it('Escape đóng và trả focus về trigger', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Harness onOpenChange={onOpenChange} />);
    const trigger = screen.getByRole('button', { name: 'Mở' });
    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('beforeClose trả false chặn Escape và nút đóng; trả true cho đóng', async () => {
    const user = userEvent.setup();
    let allow = false;
    render(<Harness beforeClose={() => allow} />);
    await user.click(screen.getByRole('button', { name: 'Mở' }));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    allow = true;
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('click ngoài đi qua beforeClose', async () => {
    const user = userEvent.setup();
    const beforeClose = vi.fn(() => false);
    render(<Harness beforeClose={beforeClose} />);
    await user.click(screen.getByRole('button', { name: 'Mở' }));
    await user.pointer({ keys: '[MouseLeft]', target: document.querySelector('.bg-scrim')! });
    expect(beforeClose).toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('trap focus: Tab xoay vòng trong dialog', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Mở' }));
    for (let i = 0; i < 6; i++) {
      await user.tab();
      expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
    }
  });

  it('controlled: open do cha điều khiển', async () => {
    const user = userEvent.setup();
    function C() {
      const [open, setOpen] = useState(true);
      return <Dialog title="T" open={open} onOpenChange={setOpen} />;
    }
    render(<C />);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
