import type { Meta, StoryObj } from '@storybook/react-vite';
import { updatePreferences } from '../platform/preferences';
import { AppShell } from './AppShell';
import { setupShellI18n, ShellHarness } from './testkit';

setupShellI18n();

const meta = {
  title: 'Foundation/Shell/AppShell',
  component: AppShell,
  parameters: { layout: 'fullscreen' },
  args: { navigation: [], showMockBadge: true },
  render: (args) => <ShellHarness showMockBadge={args.showMockBadge} path="/users" />,
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Expanded: Story = {
  decorators: [
    (Story) => {
      updatePreferences({ sidebarCollapsed: false });
      return <Story />;
    },
  ],
};
export const Collapsed: Story = {
  decorators: [
    (Story) => {
      updatePreferences({ sidebarCollapsed: true });
      return <Story />;
    },
  ],
};
export const NotFoundPage: Story = {
  render: () => <ShellHarness path="/khong-co" />,
};
