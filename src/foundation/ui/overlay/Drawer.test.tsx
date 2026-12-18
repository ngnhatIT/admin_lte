import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
import { Drawer } from './Drawer';

describe('Drawer', () => {
  it('kích thước theo prop size', () => {
    render(<Drawer open title="T" size="lg" />);
    expect(screen.getByRole('dialog', { name: 'T' }).className).toContain('md:w-[720px]');
  });

  it('Escape đóng, trả focus về trigger', async () => {
    const user = userEvent.setup();
    render(<Drawer title="T" trigger={<button>Mở</button>} footer={<button>Lưu</button>} />);
    const trigger = screen.getByRole('button', { name: 'Mở' });
    await user.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('beforeClose chặn Escape, nút đóng và click ngoài', async () => {
    const user = userEvent.setup();
    const beforeClose = vi.fn(() => false);
    render(<Drawer open title="T" beforeClose={beforeClose} />);
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Đóng' }));
    await user.pointer({ keys: '[MouseLeft]', target: document.querySelector('.bg-scrim')! });
    expect(beforeClose.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('trap focus khi modal', async () => {
    const user = userEvent.setup();
    render(<Drawer open title="T" footer={<button>Lưu</button>} />);
    for (let i = 0; i < 5; i++) {
      await user.tab();
      expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
    }
  });

  it('modal=false: không overlay', () => {
    const { baseElement } = render(<Drawer open modal={false} title="T" />);
    expect(baseElement.querySelector('.bg-scrim')).toBeNull();
  });

  it('console.error khi lồng drawer', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<Drawer open title="Ngoài" footer={<Drawer open title="Trong" />} />);
    expect(err).toHaveBeenCalledWith(expect.stringContaining('Không lồng drawer'));
  });
});
