import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Tooltip } from './Tooltip';

describe('Tooltip', () => {
  it('hiện khi focus bàn phím', async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Mô tả đầy đủ">
        <button>Nút</button>
      </Tooltip>,
    );
    await user.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Mô tả đầy đủ');
  });

  it('truncatedOnly: không hiện khi chữ không bị cắt', async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Đầy đủ" truncatedOnly>
        <button>
          <span data-truncate>Ngắn</span>
        </button>
      </Tooltip>,
    );
    await user.tab();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('truncatedOnly: hiện khi chữ bị cắt', async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Đầy đủ" truncatedOnly>
        <button>
          <span data-truncate>Dài…</span>
        </button>
      </Tooltip>,
    );
    const span = document.querySelector('[data-truncate]')!;
    Object.defineProperty(span, 'scrollWidth', { configurable: true, value: 200 });
    await user.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Đầy đủ');
  });
});
