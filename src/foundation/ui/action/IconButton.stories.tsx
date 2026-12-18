import type { Meta, StoryObj } from '@storybook/react-vite';
import { Pencil, Trash2 } from 'lucide-react';
import { IconButton } from './IconButton';

const meta = {
  title: 'Foundation/UI/IconButton',
  component: IconButton,
  args: { label: 'Sửa', icon: <Pencil aria-hidden className="size-4" /> },
} satisfies Meta<typeof IconButton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Primary: Story = { args: { variant: 'primary' } };
export const Danger: Story = {
  args: { variant: 'danger', label: 'Xóa', icon: <Trash2 aria-hidden className="size-4" /> },
};
export const Disabled: Story = { args: { disabled: true } };
export const Loading: Story = { args: { loading: true } };
export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-3">
      {(['sm', 'md', 'lg', 'xl'] as const).map((s) => (
        <IconButton key={s} {...args} size={s} />
      ))}
    </div>
  ),
};
