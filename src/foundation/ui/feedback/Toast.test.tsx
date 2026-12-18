import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ToastProvider, useToast, type ToastOptions } from './Toast';

function Trigger({ o }: { o: ToastOptions }) {
  const { show } = useToast();
  return <button onClick={() => show(o)}>go</button>;
}
const setup = (o: ToastOptions) => {
  render(
    <ToastProvider>
      <Trigger o={o} />
    </ToastProvider>,
  );
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('success tự đóng sau 4s, info sau 6s', () => {
  setup({ tone: 'success', title: 'Đã lưu' });
  fireEvent.click(screen.getByText('go'));
  expect(screen.getAllByText('Đã lưu').length).toBeGreaterThan(0);
  act(() => void vi.advanceTimersByTime(3900));
  expect(screen.queryAllByText('Đã lưu').length).toBeGreaterThan(0);
  act(() => void vi.advanceTimersByTime(200));
  expect(screen.queryAllByText('Đã lưu')).toHaveLength(0);
});

it('info còn sau 4s, hết sau 6s', () => {
  setup({ tone: 'info', title: 'Tin' });
  fireEvent.click(screen.getByText('go'));
  act(() => void vi.advanceTimersByTime(5000));
  expect(screen.queryAllByText('Tin').length).toBeGreaterThan(0);
  act(() => void vi.advanceTimersByTime(1100));
  expect(screen.queryAllByText('Tin')).toHaveLength(0);
});

it('tối đa 3 toast, mới nhất ở trên', () => {
  let n = 0;
  function Multi() {
    const { show } = useToast();
    return <button onClick={() => show({ tone: 'info', title: `T${++n}` })}>add</button>;
  }
  render(
    <ToastProvider>
      <Multi />
    </ToastProvider>,
  );
  for (let i = 0; i < 4; i++) fireEvent.click(screen.getByText('add'));
  const items = screen.getAllByRole('listitem');
  expect(items).toHaveLength(3);
  // DOM cũ -> mới; flex-col-reverse đưa mới nhất lên trên
  expect(items.at(-1)).toHaveTextContent('T4');
  expect(items[0]?.parentElement?.className).toContain('flex-col-reverse');
  expect(screen.queryByText('T1')).toBeNull();
});

it('dừng đếm giờ khi hover', () => {
  setup({ tone: 'success', title: 'Giữ' });
  fireEvent.click(screen.getByText('go'));
  fireEvent.pointerMove(screen.getByRole('region'));
  act(() => void vi.advanceTimersByTime(10000));
  expect(screen.queryAllByText('Giữ').length).toBeGreaterThan(0);
});

it('nút đóng có accessible name', () => {
  setup({ tone: 'success', title: 'X' });
  fireEvent.click(screen.getByText('go'));
  fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
  expect(screen.queryAllByText('X')).toHaveLength(0);
});
