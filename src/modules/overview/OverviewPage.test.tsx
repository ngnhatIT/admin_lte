import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { addModuleResources, i18n, initI18n } from '@/foundation/platform/i18n';
import { overviewService, type OverviewData } from './api';
import OverviewPage from './OverviewPage';
import { overviewManifest } from './manifest';

beforeAll(() => {
  if (!i18n.isInitialized) initI18n();
  addModuleResources('overview', overviewManifest.locales ?? {});
});

describe('Overview', () => {
  const show = (data: OverviewData) => {
    vi.spyOn(overviewService, 'get').mockResolvedValue(data);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <OverviewPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );
  };
  it('backend không trả phần nào (không có quyền) → EmptyState', async () => {
    show({});
    expect(await screen.findByText('Chưa có dữ liệu để hiển thị.')).toBeInTheDocument();
  });
  it('chỉ hiện tile cho phần backend trả về', async () => {
    show({ products: { total: 320, active: 288 } });
    expect(await screen.findByRole('link', { name: /Sản phẩm.*320/ })).toHaveAttribute(
      'href',
      '/products',
    );
    expect(screen.queryByRole('link', { name: /Người dùng/ })).not.toBeInTheDocument();
  });
  it('manifest: route "/" và menu nhóm workspace', () => {
    expect(overviewManifest.routes[0]?.path).toBe('/');
    expect(overviewManifest.navigation[0]?.group).toBe('workspace');
    expect(Object.keys(overviewManifest.locales ?? {}).sort()).toEqual(['en', 'ja', 'vi']);
  });
});
