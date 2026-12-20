import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { useFocusRescue } from './useFocusRescue';

const main = () => document.getElementById('main');
function Demo() {
  const [shown, setShown] = useState(true);
  useFocusRescue(main);
  return (
    <main id="main" tabIndex={-1}>
      {shown && <button onClick={() => setShown(false)}>Xóa</button>}
    </main>
  );
}

describe('A1: focus không rơi về body khi nút đang focus bị gỡ', () => {
  it('chuyển focus về vùng nội dung', async () => {
    render(
      <MemoryRouter>
        <Demo />
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Xóa' }));
    await act(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    expect(document.activeElement).toBe(main());
  });
});
