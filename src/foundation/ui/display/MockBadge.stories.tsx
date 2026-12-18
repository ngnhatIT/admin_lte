import type { Meta, StoryObj } from '@storybook/react-vite';
import { MockBadge } from './MockBadge';

const meta = { title: 'Foundation/UI/MockBadge', component: MockBadge } satisfies Meta<
  typeof MockBadge
>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
