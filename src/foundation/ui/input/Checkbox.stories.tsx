import type { Meta, StoryObj } from '@storybook/react-vite';
import { Checkbox } from './Checkbox';

const meta = {
  title: 'Foundation/UI/Checkbox',
  component: Checkbox,
  args: { label: 'Gửi email thông báo' },
} satisfies Meta<typeof Checkbox>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Checked: Story = { args: { defaultChecked: true } };
export const Indeterminate: Story = { args: { checked: 'indeterminate' } };
export const Helper: Story = { args: { helper: 'Có thể tắt sau trong cài đặt' } };
export const Required: Story = { args: { required: true, label: 'Tôi đồng ý điều khoản' } };
export const Invalid: Story = {
  args: { required: true, label: 'Tôi đồng ý điều khoản', error: 'Bạn cần đồng ý để tiếp tục' },
};
export const Disabled: Story = { args: { disabled: true } };
export const DisabledChecked: Story = { args: { disabled: true, defaultChecked: true } };
