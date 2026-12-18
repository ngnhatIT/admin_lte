import type { Meta, StoryObj } from '@storybook/react-vite';
import { Select } from './Select';

const options = [
  { value: 'admin', label: 'Quản trị viên' },
  { value: 'manager', label: 'Quản lý' },
  { value: 'viewer', label: 'Người xem' },
];

const meta = {
  title: 'Foundation/UI/Select',
  component: Select,
  args: { label: 'Vai trò', options, placeholder: 'Chọn vai trò' },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Select>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithValue: Story = { args: { defaultValue: 'manager' } };
export const Helper: Story = { args: { helper: 'Quyết định quyền truy cập' } };
export const Required: Story = { args: { required: true } };
export const Invalid: Story = { args: { required: true, error: 'Vui lòng chọn vai trò' } };
export const Disabled: Story = { args: { disabled: true, defaultValue: 'viewer' } };
