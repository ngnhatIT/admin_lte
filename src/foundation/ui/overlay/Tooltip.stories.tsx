import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tooltip } from './Tooltip';

const meta = {
  title: 'Foundation/UI/Tooltip',
  component: Tooltip,
  args: {
    open: true,
    content: 'Quản lý người dùng',
    side: 'bottom',
    children: (
      <button
        type="button"
        className="border-control-border bg-surface text-text min-h-10 rounded-lg border px-4 text-sm"
      >
        Người dùng
      </button>
    ),
  },
  decorators: [
    (Story) => (
      <div className="p-16">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Tooltip>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Right: Story = { args: { side: 'right' } };
