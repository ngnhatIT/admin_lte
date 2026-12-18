import type { Meta, StoryObj } from '@storybook/react-vite';
import { AlertDialog } from './AlertDialog';

const meta = {
  title: 'Foundation/UI/AlertDialog',
  component: AlertDialog,
  parameters: { layout: 'fullscreen' },
  args: { open: true, onConfirm: () => {} },
} satisfies Meta<typeof AlertDialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: 'Khóa tài khoản này?',
    description: 'Người dùng không thể đăng nhập cho đến khi được mở khóa.',
    confirmLabel: 'Khóa tài khoản',
  },
};

export const Danger: Story = {
  args: {
    title: 'Xóa người dùng này?',
    description: 'Thao tác này không thể hoàn tác.',
    confirmLabel: 'Xóa người dùng',
    tone: 'danger',
  },
};

export const WithConfirmText: Story = {
  args: {
    title: 'Xóa người dùng này?',
    description: 'Toàn bộ dữ liệu liên quan sẽ bị xóa vĩnh viễn.',
    confirmLabel: 'Xóa người dùng',
    tone: 'danger',
    confirmText: 'Nguyễn Văn An',
  },
};
