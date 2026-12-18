import type { Meta, StoryObj } from '@storybook/react-vite';
import { NotFound } from './NotFound';
import { Routed, setupShellI18n } from './testkit';

setupShellI18n();

const meta = {
  title: 'Foundation/Shell/NotFound',
  component: NotFound,
  decorators: [
    (Story) => (
      <Routed>
        <Story />
      </Routed>
    ),
  ],
} satisfies Meta<typeof NotFound>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
