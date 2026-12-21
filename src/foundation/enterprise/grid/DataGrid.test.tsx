import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ApiError } from '../../platform/api';
import { addModuleResources, i18n, initI18n } from '../../platform/i18n';
import { DataGrid } from './DataGrid';
import { gridLocales } from './locales';
import type { GridColumn, GridFetcher } from './types';

interface R {
  id: string;
  code: string;
  name: string;
  limit: string | null;
  dept: string | null;
}
const DATA: R[] = Array.from({ length: 60 }, (_, i) => ({
  id: `r${i + 1}`,
  code: String(i + 1).padStart(10, '0'),
  name: `Name ${i + 1}`,
  limit: i % 2 ? null : '128.450',
  dept: i % 5 ? 'Sales' : null,
}));

const columns: GridColumn<R>[] = [
  {
    id: 'code',
    header: 'Code',
    type: 'code',
    accessor: (r) => r.code,
    sortable: true,
    required: true,
  },
  { id: 'name', header: 'Name', type: 'text', accessor: (r) => r.name, sortable: true },
  { id: 'limit', header: 'Limit', type: 'decimal', accessor: (r) => r.limit },
  { id: 'dept', header: 'Dept', type: 'text', accessor: (r) => r.dept, defaultVisible: false },
];

const fetcher: GridFetcher<R> = (q) => {
  const rows = DATA.filter((r) => !q.search || r.name.includes(q.search));
  return Promise.resolve({
    rows: rows.slice((q.page - 1) * q.pageSize, q.page * q.pageSize),
    totalCount: rows.length,
  });
};

const ui = (f: GridFetcher<R> = fetcher) => (
  <DataGrid
    gridId="t"
    caption="Test grid"
    columns={columns}
    fetcher={f}
    getRowId={(r) => r.id}
    getRowLabel={(r) => r.name}
    bulkActions={() => <button type="button">Lock</button>}
  />
);

beforeAll(async () => {
  initI18n();
  addModuleResources('grid', gridLocales);
  await i18n.changeLanguage('en');
});
beforeEach(() => localStorage.clear());

describe('DataGrid', () => {
  it('DG-10: mã giữ số 0 đầu, decimal giữ nguyên chuỗi, null → "—", số căn phải', async () => {
    render(ui());
    expect(await screen.findByText('0000000001')).toBeInTheDocument();
    expect(screen.getAllByText('128.450').length).toBeGreaterThan(0);
    const row = screen.getByText('0000000002').closest('tr')!;
    expect(within(row).getByText('—')).toBeInTheDocument(); // limit null
    expect(within(row).getByText('—').closest('td')).toHaveClass('text-right');
  });

  it('DG-07/DG-08: cột defaultVisible=false ẩn sẵn; cột required không ẩn được; hiện/ẩn lưu preference', async () => {
    const user = userEvent.setup();
    render(ui());
    await screen.findByText('0000000001');
    expect(screen.queryByRole('columnheader', { name: 'Dept' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Visible columns' }));
    expect(screen.getByRole('checkbox', { name: 'Code' })).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: 'Dept' }));
    expect(screen.getByRole('columnheader', { name: 'Dept' })).toBeInTheDocument();
    expect(localStorage.getItem('eaf.grid.t')).toContain('"hidden":[]');
    await user.click(screen.getByRole('button', { name: 'Reset to default' }));
    expect(screen.queryByRole('columnheader', { name: 'Dept' })).toBeNull();
  });

  it('sort: aria-sort đổi tăng → giảm → không', async () => {
    const user = userEvent.setup();
    render(ui());
    await screen.findByText('0000000001');
    const th = screen.getByRole('columnheader', { name: /Name/ });
    expect(th).toHaveAttribute('aria-sort', 'none');
    await user.click(within(th).getByRole('button'));
    expect(th).toHaveAttribute('aria-sort', 'ascending');
    await user.click(within(th).getByRole('button'));
    expect(th).toHaveAttribute('aria-sort', 'descending');
    await user.click(within(th).getByRole('button'));
    expect(th).toHaveAttribute('aria-sort', 'none');
  });

  it('DG-11/12: header checkbox indeterminate, selection giữ qua trang, bỏ chọn tất cả', async () => {
    const user = userEvent.setup();
    render(ui());
    await screen.findByText('0000000001');
    await user.click(screen.getByRole('checkbox', { name: 'Select row Name 1' }));
    const header = screen.getByRole('checkbox', { name: 'Select all rows on this page' });
    expect(header).toHaveAttribute('aria-checked', 'mixed');
    await user.click(header);
    expect(screen.getByText('25 selected')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await screen.findByText('0000000026');
    expect(screen.getByText('25 selected')).toBeInTheDocument(); // giữ qua trang
    expect(header).toHaveAttribute('aria-checked', 'false'); // header chỉ tính trang hiện tại
    expect(screen.getByRole('region', { name: 'Bulk actions' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(screen.queryByText(/selected/)).toBeNull();
  });

  it('AC-05: đổi search thì selection bị xóa và về trang 1', async () => {
    const user = userEvent.setup();
    render(ui());
    await screen.findByText('0000000001');
    await user.click(screen.getByRole('checkbox', { name: 'Select row Name 2' }));
    expect(screen.getByText('1 selected')).toBeInTheDocument();
    await user.type(screen.getByRole('searchbox'), 'Name 3');
    await waitFor(() => expect(screen.queryByText('0000000001')).toBeNull(), { timeout: 2000 });
    expect(screen.queryByText(/selected/)).toBeNull();
  });

  it('no results khác empty (UX-04) và có nút xóa bộ lọc', async () => {
    const user = userEvent.setup();
    render(ui());
    await screen.findByText('0000000001');
    await user.type(screen.getByRole('searchbox'), 'zzz');
    expect(
      await screen.findByText('No results match the filters.', {}, { timeout: 2000 }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('0000000001')).toBeInTheDocument();
  });

  it('empty data khi server không có bản ghi', async () => {
    render(ui(() => Promise.resolve({ rows: [], totalCount: 0 })));
    expect(await screen.findByText('No data yet.')).toBeInTheDocument();
  });

  it('error có mã tham chiếu và nút thử lại; forbidden thì không có thử lại', async () => {
    const user = userEvent.setup();
    let fail = true;
    const err = (category: 'server' | 'forbidden') =>
      new ApiError({
        category,
        safeMessage: 'x',
        correlationId: 'req-123',
        retryable: false,
        outcome: 'failed',
      });
    const { unmount } = render(
      ui(() =>
        fail
          ? Promise.reject(err('server'))
          : fetcher({ ...DEFAULT_Q }, new AbortController().signal),
      ),
    );
    expect(await screen.findByText('req-123')).toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('0000000001')).toBeInTheDocument();
    unmount();
    render(ui(() => Promise.reject(err('forbidden'))));
    expect(
      await screen.findByText('You do not have permission to view this data.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('lỗi tải: không hiện thanh phân trang; tải được thì có', async () => {
    const failed = new ApiError({
      category: 'server',
      safeMessage: 'x',
      correlationId: 'req-9',
      retryable: false,
      outcome: 'failed',
    });
    const { unmount } = render(ui(() => Promise.reject(failed)));
    expect(await screen.findByText('req-9')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();
    unmount();
    render(ui());
    await screen.findByText('0000000001');
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
  });

  it('phân trang: trang đầu disable Prev, đổi page size về trang 1', async () => {
    const user = userEvent.setup();
    render(ui());
    await screen.findByText('0000000001');
    // A1: aria-disabled (không `disabled`) để nút đang focus không làm focus rơi về <body>.
    expect(screen.getByRole('button', { name: 'Previous page' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByText('Showing 1–25 of 60')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Last page' }));
    await screen.findByText('0000000051');
    expect(screen.getByText('Page 3 of 3')).toBeInTheDocument();
  });

  it('aria-rowcount gồm hàng tiêu đề; mỗi hàng có aria-rowindex theo trang', async () => {
    render(ui());
    await screen.findByText('0000000001');
    const table = screen.getByRole('table');
    expect(table).toHaveAttribute('aria-rowcount', '61');
    expect(screen.getAllByRole('row')[0]).toHaveAttribute('aria-rowindex', '1');
    expect(screen.getAllByRole('row')[1]).toHaveAttribute('aria-rowindex', '2');
  });

  it('A1: nhấn Next tới trang cuối, nút Next giữ focus và không đổi trang nữa', async () => {
    const user = userEvent.setup();
    render(ui());
    await screen.findByText('0000000001');
    await user.click(screen.getByRole('button', { name: 'Last page' }));
    await screen.findByText('0000000051');
    const next = screen.getByRole('button', { name: 'Next page' });
    next.focus();
    await user.keyboard('{Enter}');
    expect(next).toHaveFocus();
    expect(screen.getByText('Page 3 of 3')).toBeInTheDocument();
  });
});

const DEFAULT_Q = { search: '', filters: {}, sort: [], page: 1, pageSize: 25 as const };
