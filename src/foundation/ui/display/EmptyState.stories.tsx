import type { Meta, StoryObj } from '@storybook/react-vite';
import { EmptyState } from './EmptyState';

const meta = { title: 'Foundation/UI/EmptyState', component: EmptyState } satisfies Meta<
  typeof EmptyState
>;
export default meta;
type S = StoryObj<typeof meta>;

export const Empty: S = { args: { variant: 'empty', title: 'Chưa có người dùng nào.' } };
export const NoResults: S = {
  args: {
    variant: 'no-results',
    title: 'Không có kết quả phù hợp với bộ lọc.',
    action: (
      <button
        type="button"
        className="border-control-border bg-surface text-text rounded-md border px-3 py-1.5 text-sm font-medium"
      >
        Xóa bộ lọc
      </button>
    ),
  },
};
