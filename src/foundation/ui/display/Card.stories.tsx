import type { Meta, StoryObj } from '@storybook/react-vite';
import { Users } from 'lucide-react';
import { Card } from './Card';

const meta = { title: 'Foundation/UI/Card', component: Card } satisfies Meta<typeof Card>;
export default meta;
type S = StoryObj<typeof meta>;

export const Default: S = {
  args: { title: 'Người dùng mới', children: <p className="text-sm">Nội dung của khối.</p> },
};
export const WithTools: S = {
  args: {
    title: 'Người dùng mới theo tháng',
    icon: Users,
    collapsible: true,
    maximizable: true,
    tools: (
      <button type="button" className="text-primary-text text-sm font-medium">
        Thêm người dùng
      </button>
    ),
    footer: <span className="text-text-secondary text-sm">Cập nhật 19/12/2026</span>,
    children: <p className="text-sm">Nội dung của khối.</p>,
  },
};
