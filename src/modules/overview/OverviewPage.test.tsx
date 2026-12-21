import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { addModuleResources, i18n, initI18n } from '@/foundation/platform/i18n';
import { overviewService, type OverviewData } from './api';
import OverviewPage from './OverviewPage';
import { overviewManifest } from './manifest';

// Trang đọc quyền từ phiên (link tới Nhật ký/Báo cáo chỉ hiện khi có quyền); test thay bằng danh sách quyền giả.
const perms = vi.hoisted(() => ({ list: ['audit.read', 'reports.read'] }));
vi.mock('@/foundation/platform/auth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/foundation/platform/auth')>()),
  useAuthorization: () => ({ can: (p: string) => perms.list.includes(p) }),
}));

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
  it('chỉ hiện ô số cho phần backend trả về; ô là link tới danh sách đã lọc', async () => {
    show({ products: { total: 320, active: 288, discontinued: 32 } });
    expect(await screen.findByRole('link', { name: /320.*Sản phẩm/ })).toHaveAttribute(
      'href',
      '/products',
    );
    expect(screen.getByRole('link', { name: /32.*Ngừng bán/ })).toHaveAttribute(
      'href',
      '/products?f.status=discontinued',
    );
    expect(screen.queryByRole('link', { name: /Người dùng/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Hoạt động gần đây' })).not.toBeInTheDocument();
  });

  // Biểu đồ nạp lazy (Recharts): khi chạy cả bộ trên máy yếu, lần import đầu vượt 1 giây mặc định của findBy.
  const slow = { timeout: 8000 };
  it('đủ quyền: 4 ô số, 2 biểu đồ, timeline, người dùng mới', { timeout: 20000 }, async () => {
    show({
      users: {
        total: 1204,
        locked: 134,
        byMonth: Array.from({ length: 12 }, (_, i) => ({
          month: `2026-${String(i + 1).padStart(2, '0')}`,
          count: 100,
        })),
        newest: [{ id: 'u9', name: 'Lê Văn Mới', createdAt: '2026-12-19T08:00:00+07:00' }],
      },
      products: {
        total: 320,
        active: 288,
        discontinued: 32,
        byCategory: [{ category: 'hardware', count: 320 }],
      },
      recent: [
        {
          id: 'e1',
          at: '2026-12-19T08:23:00+07:00',
          actor: 'Trần Quản Lý',
          action: 'sign-out',
          resourceType: 'session',
          resourceRef: null,
          result: 'success',
        },
      ],
    });
    expect(await screen.findByRole('link', { name: /1\.204.*Người dùng/ })).toHaveAttribute(
      'href',
      '/users',
    );
    expect(screen.getByRole('link', { name: /134.*Đã khóa/ })).toHaveAttribute(
      'href',
      '/users?f.status=locked',
    );
    expect(
      await screen.findByRole('table', { name: 'Người dùng mới theo tháng' }, slow),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('table', { name: 'Sản phẩm theo danh mục' }, slow),
    ).toBeInTheDocument();
    const recent = screen.getByRole('region', { name: 'Hoạt động gần đây' });
    expect(within(recent).getAllByRole('listitem')).toHaveLength(1);
    expect(within(recent).getByRole('link', { name: 'Xem nhật ký' })).toHaveAttribute(
      'href',
      '/audit',
    );
    const newest = screen.getByRole('region', { name: 'Người dùng mới' });
    expect(within(newest).getByRole('link', { name: 'Lê Văn Mới' })).toHaveAttribute(
      'href',
      '/users/u9',
    );
  });
  it('U8: 03:30 sáng 21/12 giờ VN (20:30Z hôm trước) nhóm vào ngày 21, không phải ngày 20', async () => {
    show({
      recent: [
        {
          id: 'e2',
          at: '2026-12-20T20:30:00Z',
          actor: 'A',
          action: 'sign-out',
          resourceType: 'session',
          resourceRef: null,
          result: 'success',
        },
      ],
    });
    const recent = await screen.findByRole('region', { name: 'Hoạt động gần đây' });
    expect(within(recent).getByText(/21\/12\/2026/)).toBeInTheDocument();
    expect(within(recent).queryByText(/20\/12\/2026/)).not.toBeInTheDocument();
  });
  it('hoạt động gần đây: hành động và đối tượng được dịch, mã là link tới nhật ký, "thất bại" tô danger', async () => {
    show({
      recent: [
        {
          id: 'e3',
          at: '2026-12-19T08:23:00+07:00',
          actor: 'Trần Quản Lý',
          action: 'approve',
          resourceType: 'purchaseOrders',
          resourceRef: 'PO-0001',
          result: 'failed',
        },
      ],
    });
    const recent = await screen.findByRole('region', { name: 'Hoạt động gần đây' });
    expect(within(recent).getByText(/Duyệt · đơn mua hàng/)).toBeInTheDocument();
    expect(within(recent).getByRole('link', { name: 'PO-0001' })).toHaveAttribute(
      'href',
      '/audit?q=PO-0001',
    );
    expect(within(recent).getByText(/thất bại/)).toHaveClass('text-danger-fg');
  });
  it('biểu đồ: có reports.read thì có link "Xem báo cáo"; không có quyền thì không', async () => {
    const data: OverviewData = {
      products: { total: 1, active: 1, byCategory: [{ category: 'hardware', count: 1 }] },
    };
    show(data);
    const card = await screen.findByRole('region', { name: 'Sản phẩm theo danh mục' });
    expect(within(card).getByRole('link', { name: 'Xem báo cáo' })).toHaveAttribute(
      'href',
      '/reports',
    );
    cleanup();
    perms.list = [];
    try {
      show(data);
      const again = await screen.findByRole('region', { name: 'Sản phẩm theo danh mục' });
      expect(within(again).queryByRole('link', { name: 'Xem báo cáo' })).not.toBeInTheDocument();
    } finally {
      perms.list = ['audit.read', 'reports.read'];
    }
  });
  it('R5: route "/" và menu khai báo quyền overview.read', () => {
    expect(overviewManifest.routes[0]?.permission).toBe('overview.read');
    expect(overviewManifest.navigation[0]?.permission).toBe('overview.read');
  });
  it('manifest: route "/" và menu nhóm workspace', () => {
    expect(overviewManifest.routes[0]?.path).toBe('/');
    expect(overviewManifest.navigation[0]?.group).toBe('workspace');
    expect(Object.keys(overviewManifest.locales ?? {}).sort()).toEqual(['en', 'ja', 'vi']);
  });
});
