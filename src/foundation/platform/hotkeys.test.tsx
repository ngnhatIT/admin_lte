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
