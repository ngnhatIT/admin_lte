import type { Meta, StoryObj } from '@storybook/react-vite';
import { Plus } from 'lucide-react';
import { Button } from './Button';

const meta = { title: 'Foundation/UI/Button', component: Button } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { variant: 'primary', children: 'Lưu' } };
export const Secondary: Story = { args: { variant: 'secondary', children: 'Hủy' } };
export const Danger: Story = { args: { variant: 'danger', children: 'Xóa' } };
export const WithIcon: Story = {
  args: {
    variant: 'primary',
    leadingIcon: <Plus aria-hidden className="size-4" />,
    children: 'Thêm mới',
  },
};
export const Disabled: Story = { args: { variant: 'primary', disabled: true, children: 'Lưu' } };
export const DisabledSecondary: Story = { args: { disabled: true, children: 'Hủy' } };
export const Loading: Story = { args: { variant: 'primary', loading: true, children: 'Lưu' } };
export const LoadingDanger: Story = { args: { variant: 'danger', loading: true, children: 'Xóa' } };
export const LongLabel: Story = { args: { variant: 'primary', children: 'Xác nhận và gửi duyệt' } };
export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      {(['sm', 'md', 'lg', 'xl'] as const).map((s) => (
        <Button key={s} variant="primary" size={s}>
          Lưu {s}
        </Button>
      ))}
    </div>
  ),
};
