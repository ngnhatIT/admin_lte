import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from './Avatar';

const meta = { title: 'Foundation/UI/Avatar', component: Avatar } satisfies Meta<typeof Avatar>;
export default meta;
type S = StoryObj<typeof meta>;

export const Initials: S = { args: { name: 'Nguyễn Văn An' } };
export const Sizes: S = {
  args: { name: '山田 太郎' },
  render: () => (
    <div className="flex items-center gap-3">
      <Avatar name="山田 太郎" size="sm" />
      <Avatar name="Trần Quản Lý" size="md" />
      <Avatar name="Lê Chỉ Xem" size="lg" />
    </div>
  ),
};
