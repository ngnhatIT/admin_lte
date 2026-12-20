import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';
import { Breadcrumb } from './Breadcrumb';
import { setupShellI18n } from './testkit';

beforeAll(setupShellI18n);
const setup = (items: { label: string; to?: string }[]) =>
  render(
    <MemoryRouter>
      <Breadcrumb items={items} />
    </MemoryRouter>,
  );

describe('Breadcrumb', () => {
  it('mục cuối là trang hiện tại, mục trước là liên kết', () => {
    setup([{ label: 'Người dùng', to: '/users' }, { label: 'Chi tiết' }]);
    expect(screen.getByRole('navigation', { name: 'Đường dẫn trang' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Người dùng' })).toHaveAttribute('href', '/users');
    expect(screen.getByText('Chi tiết').closest('[aria-current]')).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
  it('cắt "…" có tooltip đầy đủ khi bị cắt', async () => {
    const user = userEvent.setup();
    setup([{ label: 'Trang chủ', to: '/' }, { label: 'Tên rất dài' }]);
    const el = screen.getByText('Tên rất dài');
    expect(el).toHaveClass('truncate');
    Object.defineProperty(el, 'scrollWidth', { configurable: true, value: 500 });
    await user.hover(el);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Tên rất dài');
  });
  it('rỗng thì không render', () => {
    const { container } = setup([]);
    expect(container).toBeEmptyDOMElement();
  });
  it('chỉ một mục (trùng tiêu đề trang) thì không render', () => {
    const { container } = setup([{ label: 'Tổng quan' }]);
    expect(container).toBeEmptyDOMElement();
  });
});
