import type { Meta, StoryObj } from '@storybook/react-vite';
import { Dialog } from './Dialog';

const meta = {
  title: 'Foundation/UI/Dialog',
  component: Dialog,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Dialog>;
export default meta;

export const Default: StoryObj<typeof meta> = {
  args: {
    open: true,
    title: 'Đổi vai trò người dùng',
    description: 'Vai trò mới có hiệu lực ở lần đăng nhập kế tiếp.',
    children: <p className="text-sm">Nguyễn Văn An sẽ chuyển từ Operator sang Manager.</p>,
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
          Lưu thay đổi
        </button>
      </>
    ),
  },
};
