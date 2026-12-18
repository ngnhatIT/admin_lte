import type { Meta, StoryObj } from '@storybook/react-vite';
import { ErrorState } from './ErrorState';

const meta = { title: 'Foundation/UI/ErrorState', component: ErrorState } satisfies Meta<
  typeof ErrorState
>;
export default meta;
type S = StoryObj<typeof meta>;

const btn =
  'border-control-border bg-surface text-text rounded-md border px-3 py-1.5 text-sm font-medium';
export const Error: S = {
  args: {
    title: 'Không tải được danh sách người dùng.',
    description: 'Hệ thống đang gặp sự cố. Hãy thử lại sau ít phút.',
    reference: 'c0ffee-0042-7a1b',
    actions: (
      <button type="button" className={btn}>
        Thử lại
      </button>
    ),
  },
};
export const Forbidden: S = {
  args: {
    variant: 'forbidden',
    title: 'Bạn không có quyền xem trang này.',
    description: 'Liên hệ quản trị viên để được cấp quyền.',
  },
};
