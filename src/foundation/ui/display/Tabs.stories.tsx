import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tabs } from './Tabs';

const meta = {
  title: 'Foundation/UI/Tabs',
  component: Tabs,
  decorators: [
    (Story) => (
      <div className="bg-surface border-border w-[560px] rounded-lg border">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Tabs>;
export default meta;
type S = StoryObj<typeof meta>;

export const Default: S = {
  args: {
    label: 'Hồ sơ',
    tabs: [
      {
        id: 'info',
        label: 'Thông tin',
        content: <p className="text-sm">Email, ngày sinh, phòng ban.</p>,
      },
      { id: 'activity', label: 'Hoạt động', content: <p className="text-sm">Dòng thời gian.</p> },
      { id: 'perm', label: 'Quyền', content: <p className="text-sm">Danh sách quyền.</p> },
    ],
  },
};
