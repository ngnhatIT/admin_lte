import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef } from 'react';
import { expect, test, vi } from 'vitest';
import { registerHotkey, useHotkey } from './hotkeys';

function Form({ onSave }: { onSave: () => void }) {
  const ref = useRef<HTMLFormElement>(null);
  useHotkey('mod+s', () => (onSave(), true), { within: ref });
  return (
    <>
      <form ref={ref}>
        <input aria-label="in" />
      </form>
      <input aria-label="out" />
    </>
  );
}

test('UX-14: từ chối phím của trình duyệt', () => {
  expect(() => registerHotkey({ combo: 'mod+w', run: () => true })).toThrow(/trình duyệt/);
});

test('AC-33: Ctrl+S chỉ chạy khi focus trong form, và không chạy khi IME đang composition', async () => {
  const save = vi.fn();
  const { getByLabelText } = render(<Form onSave={save} />);
  const u = userEvent.setup();
  await u.click(getByLabelText('out'));
  await u.keyboard('{Control>}s{/Control}');
  expect(save).not.toHaveBeenCalled();
  await u.click(getByLabelText('in'));
  await u.keyboard('{Control>}s{/Control}');
  expect(save).toHaveBeenCalledTimes(1);
  getByLabelText('in').dispatchEvent(
    new KeyboardEvent('keydown', { key: 's', ctrlKey: true, isComposing: true, bubbles: true }),
  );
  expect(save).toHaveBeenCalledTimes(1);
});

test('AC-33: "/" được nhập bình thường khi focus ở ô nhập, và chạy khi focus ngoài ô nhập', async () => {
  const run = vi.fn(() => true);
  const off = registerHotkey({ combo: '/', run });
  const { getByLabelText } = render(<input aria-label="x" />);
  const u = userEvent.setup();
  await u.click(getByLabelText('x'));
  await u.keyboard('/');
  expect(getByLabelText('x')).toHaveValue('/');
  expect(run).not.toHaveBeenCalled();
  (document.activeElement as HTMLElement).blur();
  await u.keyboard('/');
  expect(run).toHaveBeenCalledTimes(1);
  off();
});

test('S2: phím tắt toàn cục không chạy khi hộp thoại modal đang mở', async () => {
  const run = vi.fn(() => true);
  const off = registerHotkey({ combo: 'mod+k', run });
  const dlg = document.createElement('div');
  dlg.setAttribute('role', 'dialog');
  document.body.append(dlg);
  // role=dialog không modal (ví dụ bảng lệnh) không chặn phím tắt, để Ctrl+K đóng được chính nó.
  await userEvent.keyboard('{Control>}k{/Control}');
  expect(run).toHaveBeenCalledTimes(1);
  run.mockClear();
  dlg.setAttribute('aria-modal', 'true');
  await userEvent.keyboard('{Control>}k{/Control}');
  expect(run).not.toHaveBeenCalled();
  dlg.remove();
  await userEvent.keyboard('{Control>}k{/Control}');
  expect(run).toHaveBeenCalledTimes(1);
  off();
});

test('P2: Ctrl+Shift+K không kích hoạt phím Ctrl+K; giữ phím (repeat) không lặp lệnh', async () => {
  const run = vi.fn(() => true);
  const off = registerHotkey({ combo: 'mod+k', run });
  await userEvent.keyboard('{Control>}{Shift>}k{/Shift}{/Control}');
  expect(run).not.toHaveBeenCalled();
  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, repeat: true, bubbles: true }),
  );
  expect(run).not.toHaveBeenCalled();
  off();
});
