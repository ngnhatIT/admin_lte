import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { Card } from './Card';

afterEach(cleanup);

describe('Card', () => {
  it('tiêu đề là heading cấp 2 và đặt tên cho vùng', () => {
    render(<Card title="Người dùng mới">nội dung</Card>);
    expect(screen.getByRole('heading', { level: 2, name: 'Người dùng mới' })).toBeVisible();
    expect(screen.getByRole('region', { name: 'Người dùng mới' })).toBeVisible();
  });
  it('thu gọn ẩn nội dung và đổi aria-expanded', async () => {
    render(
      <Card title="A" collapsible>
        <p>nội dung</p>
      </Card>,
    );
    const btn = screen.getByRole('button', { name: 'Thu gọn' });
    expect(btn).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(btn);
    expect(screen.getByText('nội dung')).not.toBeVisible();
    expect(screen.getByRole('button', { name: 'Mở rộng' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });
  it('phóng to mở dialog chứa nội dung, Escape đóng và trả focus', async () => {
    render(
      <Card title="Biểu đồ" maximizable>
        <p>dữ liệu</p>
      </Card>,
    );
    const btn = screen.getByRole('button', { name: 'Phóng to' });
    await userEvent.click(btn);
    const dlg = screen.getByRole('dialog', { name: 'Biểu đồ' });
    expect(dlg).toHaveTextContent('dữ liệu');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(btn).toHaveFocus();
  });
});
