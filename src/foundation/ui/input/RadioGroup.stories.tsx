import type { Meta, StoryObj } from '@storybook/react-vite';
import { RadioGroup } from './RadioGroup';

const options = [
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'Tin nhắn SMS' },
  { value: 'none', label: 'Không nhận thông báo' },
];

const meta = {
  title: 'Foundation/UI/RadioGroup',
  component: RadioGroup,
  args: { label: 'Kênh thông báo', options, defaultValue: 'email' },
} satisfies Meta<typeof RadioGroup>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoSelection: Story = { args: { defaultValue: undefined } };
export const Helper: Story = { args: { helper: 'Áp dụng cho mọi thông báo hệ thống' } };
export const Required: Story = { args: { required: true } };
export const Invalid: Story = {
  args: { required: true, defaultValue: undefined, error: 'Vui lòng chọn một kênh' },
};
export const Disabled: Story = { args: { disabled: true } };
