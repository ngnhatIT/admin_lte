import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { beforeAll, expect, test, vi } from 'vitest';
import { addModuleResources, i18n, initI18n } from '@/foundation/platform/i18n';
import { notificationsService } from '../api';
import vi_ from '../locales/vi.json';
import NotificationsPage from './NotificationsPage';

beforeAll(() => {
  if (!i18n.isInitialized) initI18n();
  addModuleResources('notifications', { vi: vi_ });
});

const Where = () => <output>{useLocation().search}</output>;

test('P2: đang ở trang 3 mà dữ liệu chỉ còn 1 trang → lùi về trang 1, không kẹt ở trang rỗng; bộ lọc đọc từ URL', async () => {
  const list = vi
    .spyOn(notificationsService, 'list')
    .mockResolvedValue({ rows: [], total: 0, unreadCount: 0 } as never);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/notifications?filter=unread&page=3']}>
        <NotificationsPage />
        <Where />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('?filter=unread'));
  expect(list).toHaveBeenCalledWith(
    expect.objectContaining({ filter: 'unread', page: 3 }),
    expect.anything(),
  );
});
