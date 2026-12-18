import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { Breadcrumb } from './Breadcrumb';
import { setupShellI18n } from './testkit';

setupShellI18n();

const meta = {
  title: 'Foundation/Shell/Breadcrumb',
  component: Breadcrumb,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="flex w-96 p-4">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof Breadcrumb>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Single: Story = { args: { items: [{ label: 'Tổng quan' }] } };
export const Trail: Story = {
  args: { items: [{ label: 'Người dùng', to: '/users' }, { label: 'Chi tiết' }] },
};
export const Truncated: Story = {
  args: {
    items: [
      { label: 'Đơn đặt hàng nhà cung cấp theo từng kỳ thanh toán', to: '/orders' },
      { label: 'サプライヤー発注書の支払サイクル別一覧表示画面' },
    ],
  },
};
