import type { Meta, StoryObj } from '@storybook/react-vite';
import { LogOut, Settings, User } from 'lucide-react';
import { DropdownMenu } from './DropdownMenu';

const meta = { title: 'Foundation/UI/DropdownMenu' } satisfies Meta;
export default meta;

export const Open: StoryObj = {
  render: () => (
    <DropdownMenu.Root defaultOpen modal={false}>
      <DropdownMenu.Trigger className="border-control-border bg-surface text-text rounded-md border px-3 py-1.5 text-sm">
        Quản trị viên
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="start">
        <DropdownMenu.Label>admin@eaf-demo.vn</DropdownMenu.Label>
        <DropdownMenu.Item>
          <User aria-hidden className="size-4" /> Hồ sơ
        </DropdownMenu.Item>
        <DropdownMenu.Item>
          <Settings aria-hidden className="size-4" /> Cài đặt
        </DropdownMenu.Item>
        <DropdownMenu.Separator />
        <DropdownMenu.Item>
          <LogOut aria-hidden className="size-4" /> Đăng xuất
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  ),
};
