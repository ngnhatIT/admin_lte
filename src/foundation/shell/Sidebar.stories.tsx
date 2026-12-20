import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { buildRegistry } from '../platform/registry';
import { Sidebar } from './Sidebar';
import { allowAll, demoManifests, setupShellI18n } from './testkit';

setupShellI18n();

const meta = {
  title: 'Foundation/Shell/Sidebar',
  component: Sidebar,
  parameters: { layout: 'fullscreen' },
  args: {
    navigation: buildRegistry(demoManifests, allowAll).navigation,
    collapsed: false,
    user: { name: 'Quản trị viên' },
  },
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={['/settings/audit']}>
        <div className="h-screen w-62">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof Sidebar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Expanded: Story = { args: { onToggleCollapsed: () => {} } };
export const Collapsed: Story = {
  args: { collapsed: true, onToggleCollapsed: () => {} },
  decorators: [
    (Story) => (
      <div className="w-16 [&>div]:w-16">
        <Story />
      </div>
    ),
  ],
};
