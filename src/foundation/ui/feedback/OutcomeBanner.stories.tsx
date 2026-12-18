import type { Meta, StoryObj } from '@storybook/react-vite';
import { OutcomeBanner } from './OutcomeBanner';

const meta = { title: 'Foundation/UI/OutcomeBanner', component: OutcomeBanner } satisfies Meta<
  typeof OutcomeBanner
>;
export default meta;

const btn =
  'border-control-border bg-surface text-text rounded-md border px-3 py-1.5 text-sm font-medium';
export const Default: StoryObj<typeof meta> = {
  args: {
    message:
      'Yêu cầu đã gửi nhưng chưa nhận được phản hồi. Hãy kiểm tra lại trước khi thao tác tiếp.',
    reference: 'c0ffee-0042-7a1b',
    actions: (
      <>
        <button type="button" className={btn}>
          Kiểm tra lại
        </button>
        <button type="button" className={btn}>
          Mở bản ghi
        </button>
      </>
    ),
  },
};
