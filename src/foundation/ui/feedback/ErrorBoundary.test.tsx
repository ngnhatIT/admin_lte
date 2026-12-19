import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

let faults: string[] = [];
const setFaults = (ids: string[]) => {
  faults = ids;
};
function Widget({ id }: { id: string }) {
  if (faults.includes(id)) throw new Error(`fault ${id}`);
  return <p>{id} ok</p>;
}
afterEach(() => setFaults([]));

test('REL-02/AC-13: widget lỗi hiện mã tham chiếu, widget khác vẫn dùng được; Thử lại phục hồi', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  setFaults(['a']);
  render(
    <>
      <ErrorBoundary>
        <Widget id="a" />
      </ErrorBoundary>
      <ErrorBoundary>
        <Widget id="b" />
      </ErrorBoundary>
    </>,
  );
  expect(screen.getByText('b ok')).toBeInTheDocument();
  const ref = screen.getByRole('alert').querySelector('code')?.textContent;
  expect(ref).toMatch(/^[0-9a-f-]{36}$/);
  expect(log.mock.calls.some((c) => String(c[0]).includes(ref!))).toBe(true); // log cùng mã (OBS-01)
  setFaults([]);
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(screen.getByText('a ok')).toBeInTheDocument();
  log.mockRestore();
});

test('resetKey đổi thì thoát trạng thái lỗi', () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  setFaults(['a']);
  const { rerender } = render(
    <ErrorBoundary resetKey="/x">
      <Widget id="a" />
    </ErrorBoundary>,
  );
  expect(screen.getByRole('alert')).toBeInTheDocument();
  setFaults([]);
  rerender(
    <ErrorBoundary resetKey="/y">
      <Widget id="a" />
    </ErrorBoundary>,
  );
  expect(screen.getByText('a ok')).toBeInTheDocument();
  log.mockRestore();
});
