import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, expect, test, vi } from 'vitest';
import { ApiError } from '@/foundation/platform/api';
import { addModuleResources, i18n, initI18n } from '@/foundation/platform/i18n';
import { avatarService } from '../../api/avatar';
import vi_ from '../../locales/vi.json';
import { AvatarField } from './AvatarField';

beforeAll(() => {
  if (!i18n.isInitialized) initI18n();
  addModuleResources('account', { vi: vi_ });
});

test('P2: gỡ ảnh mất kết quả (unknown) → thông báo "chưa rõ", không báo lỗi hệ thống', async () => {
  vi.spyOn(avatarService, 'get').mockResolvedValue({ url: 'data:image/png;base64,AAAA' });
  vi.spyOn(avatarService, 'remove').mockRejectedValue(
    new ApiError({
      category: 'timeout',
      safeMessage: 'x',
      correlationId: 'c-9',
      retryable: false,
      outcome: 'unknown',
    }),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AvatarField name="A" />
    </QueryClientProvider>,
  );
  await userEvent.click(await screen.findByRole('button', { name: 'Gỡ ảnh' }));
  expect(await screen.findByText(/Chưa rõ ảnh đã được lưu/)).toBeInTheDocument();
  expect(screen.queryByText(/lỗi hệ thống/)).not.toBeInTheDocument();
});
