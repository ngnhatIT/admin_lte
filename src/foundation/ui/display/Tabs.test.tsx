import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { Tabs } from './Tabs';

const tabs = [
  { id: 'info', label: 'Thông tin', content: <p>Nội dung thông tin</p> },
  { id: 'activity', label: 'Hoạt động', content: <p>Nội dung hoạt động</p> },
  { id: 'perm', label: 'Quyền', content: <p>Nội dung quyền</p> },
];

it('tab đầu được chọn; chỉ panel đang chọn render, gắn nhãn bằng tab', () => {
  render(<Tabs label="Hồ sơ" tabs={tabs} />);
  expect(screen.getByRole('tablist', { name: 'Hồ sơ' })).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: 'Thông tin' })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('tabpanel', { name: 'Thông tin' })).toHaveTextContent(
    'Nội dung thông tin',
  );
  expect(screen.queryByText('Nội dung hoạt động')).not.toBeInTheDocument();
});

it('bàn phím: → sang tab kế, ← từ đầu vòng về cuối, Home/End; chỉ tab chọn có tabIndex 0', async () => {
  const user = userEvent.setup();
  render(<Tabs label="Hồ sơ" tabs={tabs} />);
  await user.click(screen.getByRole('tab', { name: 'Thông tin' }));
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('tab', { name: 'Hoạt động' })).toHaveFocus();
  expect(screen.getByText('Nội dung hoạt động')).toBeInTheDocument();
  await user.keyboard('{Home}{ArrowLeft}');
  expect(screen.getByRole('tab', { name: 'Quyền' })).toHaveFocus();
  expect(screen.getByRole('tab', { name: 'Thông tin' })).toHaveAttribute('tabindex', '-1');
  await user.keyboard('{End}');
  expect(screen.getByRole('tab', { name: 'Quyền' })).toHaveAttribute('aria-selected', 'true');
});

it('defaultTab chọn sẵn tab; danh sách rỗng không render gì', () => {
  const { container, rerender } = render(<Tabs label="Hồ sơ" tabs={tabs} defaultTab="perm" />);
  expect(screen.getByRole('tab', { name: 'Quyền' })).toHaveAttribute('aria-selected', 'true');
  rerender(<Tabs label="Hồ sơ" tabs={[]} />);
  expect(container).toBeEmptyDOMElement();
});

it('aria-controls chỉ trỏ tới panel đã render (tab đang chọn)', () => {
  render(<Tabs label="Hồ sơ" tabs={tabs} />);
  expect(screen.getByRole('tab', { name: 'Thông tin' })).toHaveAttribute('aria-controls');
  expect(screen.getByRole('tab', { name: 'Hoạt động' })).not.toHaveAttribute('aria-controls');
});
