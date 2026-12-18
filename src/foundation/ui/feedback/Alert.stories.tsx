import type { Meta, StoryObj } from '@storybook/react-vite';
import { Alert } from './Alert';

const meta = { title: 'Foundation/UI/Alert', component: Alert } satisfies Meta<typeof Alert>;
export default meta;
type S = StoryObj<typeof meta>;

export const Success: S = {
  args: { tone: 'success', title: 'Đã lưu', children: 'Thay đổi đã được áp dụng.' },
};
export const Info: S = {
  args: { tone: 'info', title: 'Lưu ý', children: 'Bảng phân quyền cập nhật lúc 00:00.' },
};
export const Warning: S = {
  args: {
    tone: 'warning',
    title: 'Sắp hết hạn phiên',
    children: 'Hãy lưu công việc trước khi đăng nhập lại.',
  },
};
export const Danger: S = {
  args: { tone: 'danger', title: 'Không thể lưu', children: 'Kiểm tra kết nối rồi thử lại.' },
};
export const WithActionsAndClose: S = {
  args: {
    tone: 'info',
    title: 'Có bản cập nhật',
    children: 'Tải lại trang để dùng phiên bản mới.',
    closeLabel: 'Đóng thông báo',
    onClose: () => {},
    actions: (
      <button
        type="button"
        className="border-control-border bg-surface text-text rounded-md border px-3 py-1.5 text-sm font-medium"
      >
        Tải lại
      </button>
    ),
  },
};
