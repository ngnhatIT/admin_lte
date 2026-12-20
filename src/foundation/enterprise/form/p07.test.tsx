// Đợt 2, P0-7: Ctrl/Cmd+S không được vượt nút Lưu đang khóa, và form sửa chưa đổi gì thì không gửi.
import { useRef } from 'react';
import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { z } from 'zod';
import { useEntityForm } from './useEntityForm';
import { useSubmitHotkeys } from './useSubmitHotkeys';

function Harness({ disabled, onSubmit }: { disabled: boolean; onSubmit: () => void }) {
  const ref = useRef<HTMLFormElement>(null);
  useSubmitHotkeys(ref);
  return (
    <form
      ref={ref}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <input aria-label="Tên" />
      <button type="submit" disabled={disabled}>
        Lưu
      </button>
    </form>
  );
}

it('Ctrl+S khi nút Lưu bị khóa → không gửi; mở khóa thì gửi', async () => {
  const onSubmit = vi.fn();
  const user = userEvent.setup();
  const { rerender } = render(<Harness disabled onSubmit={onSubmit} />);
  await user.click(screen.getByLabelText('Tên'));
  await user.keyboard('{Control>}s{/Control}');
  expect(onSubmit).not.toHaveBeenCalled();
  rerender(<Harness disabled={false} onSubmit={onSubmit} />);
  await user.keyboard('{Control>}s{/Control}');
  expect(onSubmit).toHaveBeenCalledTimes(1);
});

const schema = z.object({ name: z.string() });

it('form sửa chưa đổi gì: onSubmit không gọi submit (tránh PATCH {} tăng version)', async () => {
  const submit = vi.fn(async (v: { name: string }) => v);
  const { result } = renderHook(() =>
    useEntityForm({
      schema,
      defaultValues: { name: 'A' },
      submit,
      toFormValues: (v) => v,
      editing: true,
    }),
  );
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(submit).not.toHaveBeenCalled();
  act(() => result.current.form.setValue('name', 'B', { shouldDirty: true }));
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(submit).toHaveBeenCalledTimes(1);
});
