import type { Meta, StoryObj } from '@storybook/react-vite';
import { Textarea } from './Textarea';

const meta = {
  title: 'Foundation/UI/Textarea',
  component: Textarea,
  args: { label: 'Ghi chú', placeholder: 'Nhập ghi chú' },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Textarea>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Helper: Story = { args: { helper: 'Tối đa 500 ký tự' } };
export const Required: Story = { args: { required: true } };
export const Invalid: Story = { args: { defaultValue: 'x', error: 'Ghi chú quá ngắn' } };
export const ReadOnly: Story = { args: { readOnly: true, defaultValue: 'Nội dung chỉ đọc' } };
export const Disabled: Story = { args: { disabled: true, defaultValue: 'Nội dung bị khóa' } };
