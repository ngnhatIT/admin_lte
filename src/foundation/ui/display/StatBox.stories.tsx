import type { Meta, StoryObj } from '@storybook/react-vite';
import { Ban, Lock, Package, Users } from 'lucide-react';
import { StatBox } from './StatBox';

const meta = { title: 'Foundation/UI/StatBox', component: StatBox } satisfies Meta<typeof StatBox>;
export default meta;
type S = StoryObj<typeof meta>;

export const Default: S = {
  args: { tone: 'info', value: '1.204', label: 'Người dùng', icon: Users, linkLabel: 'Xem thêm' },
};
export const Row: S = {
  args: Default.args!,
  render: () => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatBox tone="info" value="1.204" label="Người dùng" icon={Users} linkLabel="Xem thêm" />
      <StatBox tone="danger" value="134" label="Đã khóa" icon={Lock} linkLabel="Xem thêm" />
      <StatBox tone="success" value="320" label="Sản phẩm" icon={Package} linkLabel="Xem thêm" />
      <StatBox
        tone="warning"
        value="32"
        label="Ngừng bán (nhãn dài để thử cắt chữ một dòng)"
        icon={Ban}
        linkLabel="Xem thêm"
      />
    </div>
  ),
};
