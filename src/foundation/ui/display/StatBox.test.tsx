import { cleanup, render, screen } from '@testing-library/react';
import { Users } from 'lucide-react';
import { afterEach, describe, expect, it } from 'vitest';
import { StatBox } from './StatBox';

afterEach(cleanup);

describe('StatBox', () => {
  it('hiện số, nhãn và dòng xem thêm, không tự tạo control', () => {
    render(
      <StatBox tone="info" value="1.204" label="Người dùng" icon={Users} linkLabel="Xem thêm" />,
    );
    expect(screen.getByText('1.204')).toBeVisible();
    expect(screen.getByText('Người dùng')).toBeVisible();
    expect(screen.getByText('Xem thêm')).toBeVisible();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
  it('bọc trong link thì accessible name gồm số và nhãn', () => {
    render(
      <a href="/users">
        <StatBox tone="success" value="320" label="Sản phẩm" icon={Users} />
      </a>,
    );
    expect(screen.getByRole('link')).toHaveAccessibleName(/320.*Sản phẩm/);
  });
});
