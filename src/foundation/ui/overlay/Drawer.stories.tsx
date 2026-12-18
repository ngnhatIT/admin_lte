import type { Meta, StoryObj } from '@storybook/react-vite';
import { Drawer } from './Drawer';

const meta = {
  title: 'Foundation/UI/Drawer',
  component: Drawer,
  parameters: { layout: 'fullscreen' },
  args: {
    open: true,
    title: 'Chi tiết người dùng',
    description: 'Xem nhanh thông tin tài khoản.',
    children: <p className="text-sm">Mã: 000123 · Nguyễn Văn An · Manager</p>,
    footer: (
      <>
        <button
          type="button"
          className="min-h-10 rounded-lg border border-control-border bg-surface px-4 text-sm text-text"
        >
          Hủy
        </button>
        <button
          type="button"
          className="min-h-10 rounded-lg bg-primary px-4 text-sm text-on-primary"
        >
          Lưu
        </button>
      </>
    ),
  },
} satisfies Meta<typeof Drawer>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Sm: Story = { args: { size: 'sm' } };
export const Md: Story = { args: { size: 'md' } };
export const Lg: Story = { args: { size: 'lg' } };
