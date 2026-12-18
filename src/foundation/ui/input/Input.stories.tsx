import type { Meta, StoryObj } from '@storybook/react-vite';
import { Input } from './Input';

const meta = {
  title: 'Foundation/UI/Input',
  component: Input,
  args: { label: 'Họ và tên', placeholder: 'Nguyễn Văn A' },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Input>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithValue: Story = { args: { defaultValue: '0000021813' } };
export const Helper: Story = { args: { helper: 'Tên hiển thị trong danh sách' } };
export const RequiredAsterisk: Story = { args: { required: true } };
export const RequiredBadge: Story = {
  args: { required: true, requiredMark: 'badge', label: '氏名' },
};
export const Invalid: Story = {
  args: { required: true, defaultValue: 'abc', error: 'Họ và tên không hợp lệ' },
};
export const ReadOnly: Story = { args: { readOnly: true, defaultValue: 'Nguyễn Văn A' } };
export const Disabled: Story = { args: { disabled: true, defaultValue: 'Nguyễn Văn A' } };
