import type { Meta, StoryObj } from '@storybook/react-vite';
import Chart from './Chart';

const meta = {
  title: 'Foundation/UI/Chart',
  component: Chart,
  decorators: [
    (Story) => (
      <div className="bg-surface w-[640px] p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Chart>;
export default meta;
type S = StoryObj<typeof meta>;

const months = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
export const Area: S = {
  args: {
    kind: 'area',
    title: 'Người dùng mới theo tháng',
    data: months.map((label, i) => ({ label, value: 80 + ((i * 37) % 60) })),
  },
};
export const Donut: S = {
  args: {
    kind: 'donut',
    title: 'Sản phẩm theo danh mục',
    data: [
      { label: 'Phần cứng', value: 80 },
      { label: 'Phần mềm', value: 80 },
      { label: 'Dịch vụ', value: 80 },
      { label: 'Vật tư', value: 80 },
    ],
  },
};
