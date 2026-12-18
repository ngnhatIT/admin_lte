import type { Meta, StoryObj } from '@storybook/react-vite';
import { Header } from './Header';
import { Routed, setupShellI18n } from './testkit';

setupShellI18n();

const meta = {
  title: 'Foundation/Shell/Header',
  component: Header,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <Routed handle={{ breadcrumb: { namespace: 'demo', key: 'users' } }}>
        <Story />
      </Routed>
    ),
  ],
} satisfies Meta<typeof Header>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const MockBadge: Story = { args: { showMockBadge: true } };
export const WithMenuButton: Story = { args: { showMockBadge: true, onOpenMenu: () => {} } };
