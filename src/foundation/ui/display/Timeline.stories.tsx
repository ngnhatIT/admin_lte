import type { Meta, StoryObj } from '@storybook/react-vite';
import { LogOut, Pencil, Plus, Trash2 } from 'lucide-react';
import { Timeline } from './Timeline';

const meta = { title: 'Foundation/UI/Timeline', component: Timeline } satisfies Meta<
  typeof Timeline
>;
export default meta;
type S = StoryObj<typeof meta>;

export const Default: S = {
  args: {
    items: [
      {
        id: '1',
        group: '19/12/2026',
        time: '08:23',
        icon: LogOut,
        tone: 'primary',
        content: 'Trần Quản Lý · Đăng xuất',
      },
      {
        id: '2',
        group: '19/12/2026',
        time: '07:46',
        icon: Plus,
        tone: 'success',
        content: '山田 太郎 · Tạo người dùng 0000000027',
      },
      {
        id: '3',
        group: '18/12/2026',
        time: '23:10',
        icon: Pencil,
        tone: 'info',
        content: 'Lê Chỉ Xem · Sửa sản phẩm 0000000040',
      },
      {
        id: '4',
        group: '18/12/2026',
        time: '21:02',
        icon: Trash2,
        tone: 'danger',
        content: 'Quản trị viên · Xóa người dùng 0000000053',
      },
    ],
  },
};
