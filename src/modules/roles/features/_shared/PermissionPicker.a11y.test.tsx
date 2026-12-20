import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PermissionPicker } from './PermissionPicker';

// A3 (FM-11): nhóm quyền có role=group, tên từ heading, lỗi gắn aria-describedby, ref focus được.
describe('PermissionPicker a11y', () => {
  it('role=group + aria-describedby tới lỗi + nhận ref', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <>
        <h2 id="h">Quyền</h2>
        <PermissionPicker
          ref={ref}
          labelledBy="h"
          catalog={['users.read']}
          value={[]}
          onChange={() => undefined}
          error="Chọn ít nhất một quyền"
        />
      </>,
    );
    const g = screen.getByRole('group', { name: 'Quyền' });
    expect(g).toHaveAttribute('aria-invalid', 'true');
    expect(g.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id);
    ref.current?.focus();
    expect(g).toHaveFocus();
  });
});
