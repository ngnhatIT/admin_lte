import type { Meta, StoryObj } from '@storybook/react-vite';
import { Skeleton } from './Skeleton';

const meta = { title: 'Foundation/UI/Skeleton', component: Skeleton } satisfies Meta<
  typeof Skeleton
>;
export default meta;

export const Rows: StoryObj<typeof meta> = {
  render: () => (
    <div className="flex w-80 flex-col gap-2" aria-busy="true">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  ),
};
