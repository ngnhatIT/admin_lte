import type { Meta, StoryObj } from '@storybook/react-vite';
import { StatusBadge } from './StatusBadge';

const meta = { title: 'Foundation/UI/StatusBadge', component: StatusBadge } satisfies Meta<
  typeof StatusBadge
>;
export default meta;
type S = StoryObj<typeof meta>;

export const Neutral: S = { args: { tone: 'neutral', children: 'Nháp' } };
export const Success: S = { args: { tone: 'success', children: 'Đang hoạt động' } };
export const Warning: S = { args: { tone: 'warning', children: 'Chờ duyệt' } };
export const Danger: S = { args: { tone: 'danger', children: 'Đã khóa' } };
export const Info: S = { args: { tone: 'info', children: 'Mới' } };
