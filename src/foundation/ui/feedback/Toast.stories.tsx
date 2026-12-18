import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect } from 'react';
import { ToastProvider, useToast, type ToastOptions } from './Toast';

function Fire({ items }: { items: ToastOptions[] }) {
  const { show } = useToast();
  useEffect(() => {
    // duration vô hạn để story tĩnh, ổn định
    items.forEach((i) => show({ ...i, duration: Infinity }));
  }, [items, show]);
  return <div className="h-48 w-96" />;
}
const render = (items: ToastOptions[]) => () => (
  <ToastProvider>
    <Fire items={items} />
  </ToastProvider>
);

const meta = { title: 'Foundation/UI/Toast', component: ToastProvider } satisfies Meta<
  typeof ToastProvider
>;
export default meta;
type S = StoryObj;

const success: ToastOptions[] = [
  { tone: 'success', title: 'Đã lưu người dùng', description: 'Nguyễn Văn An' },
];
const info: ToastOptions[] = [{ tone: 'info', title: 'Đã sao chép liên kết' }];
export const Success: S = { render: render(success) };
export const Info: S = { render: render(info) };
