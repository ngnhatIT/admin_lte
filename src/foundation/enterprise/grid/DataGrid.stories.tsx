import type { Meta, StoryObj } from '@storybook/react-vite';
import { ApiError } from '../../platform/api';
import { addModuleResources, i18n, initI18n } from '../../platform/i18n';
import { Button } from '../../ui/action/Button';
import { DataGrid, type DataGridProps } from './DataGrid';
import { gridLocales } from './locales';
import type { GridColumn, GridFetcher, GridQuery } from './types';

if (!i18n.isInitialized) initI18n();
addModuleResources('grid', gridLocales);
void i18n.changeLanguage('vi');

interface Row {
  id: string;
  code: string;
  name: string;
  kind: 'standard' | 'premium';
  creditLimit: string | null;
  note: string | null;
}

/** 1.204 bản ghi xác định, gồm ca khó: mã số 0 đầu, decimal chuỗi, null, tên Việt/Nhật dài (AC-06, UX-07). */
const DATA: Row[] = Array.from({ length: 1204 }, (_, i) => ({
  id: `r${i + 1}`,
  code: String(i + 1).padStart(10, '0'),
  name:
    i === 1
      ? 'Nguyễn Thị Quỳnh Như Phương Thảo Trần Hoàng Bảo Ngọc Lan Anh (Phòng Kế hoạch – Đầu tư và Phát triển Thị trường)'
      : i === 2
        ? '山田 太郎（営業企画部・海外事業推進グループ・第二営業課長代理）'
        : `Khách hàng ${String(i + 1).padStart(4, '0')}`,
  kind: i % 3 === 0 ? 'premium' : 'standard',
  creditLimit: i % 4 === 0 ? null : `${(i * 13) % 900}.${String((i * 37) % 1000).padStart(3, '0')}`,
  note: i % 5 === 0 ? null : 'Ghi chú',
}));
DATA[0] = { ...DATA[0]!, code: '0000021813', creditLimit: '128.450' };

declare global {
  interface Window {
    /** Chỉ cho E2E: các query mà grid đã gửi lên "server". */
    __gridCalls?: GridQuery[];
  }
}

const fetcher: GridFetcher<Row> = (q) => {
  (window.__gridCalls ??= []).push(q);
  let rows = DATA.filter(
    (r) =>
      (!q.search || [r.name, r.code].some((v) => v.includes(q.search))) &&
      (!q.filters.kind || r.kind === q.filters.kind),
  );
  const s = q.sort[0];
  if (s) {
    const key = s.id as 'code' | 'name' | 'creditLimit';
    rows = [...rows].sort((a, b) => {
      const x = a[key];
      const y = b[key];
      const c = x === y ? 0 : x === null ? 1 : y === null ? -1 : x < y ? -1 : 1;
      return (s.desc ? -c : c) || Number(a.id.slice(1)) - Number(b.id.slice(1));
    });
  }
  return Promise.resolve({
    rows: rows.slice((q.page - 1) * q.pageSize, q.page * q.pageSize),
    totalCount: rows.length,
  });
};

const columns: GridColumn<Row>[] = [
  {
    id: 'code',
    header: 'Mã',
    type: 'code',
    accessor: (r) => r.code,
    sortable: true,
    required: true,
    width: 140,
  },
  {
    id: 'name',
    header: 'Họ tên',
    type: 'text',
    accessor: (r) => r.name,
    sortable: true,
    maxWidth: 360,
  },
  { id: 'kind', header: 'Loại', type: 'enum', accessor: (r) => r.kind },
  {
    id: 'creditLimit',
    header: 'Hạn mức',
    type: 'decimal',
    accessor: (r) => r.creditLimit,
    sortable: true,
  },
  { id: 'note', header: 'Ghi chú', type: 'text', accessor: (r) => r.note, defaultVisible: false },
];

const base: DataGridProps<Row> = {
  gridId: 'story-customers',
  caption: 'Danh sách khách hàng',
  columns,
  fetcher,
  getRowId: (r) => r.id,
  getRowLabel: (r) => r.name,
  filters: [
    {
      id: 'kind',
      label: 'Loại',
      options: [
        { value: 'standard', label: 'Standard' },
        { value: 'premium', label: 'Premium' },
      ],
    },
  ],
  bulkActions: () => (
    <Button size="sm" variant="danger">
      Khóa
    </Button>
  ),
};

const meta = {
  title: 'Foundation/Enterprise/DataGrid',
  component: DataGrid<Row>,
  parameters: { layout: 'fullscreen' },
  // Mô phỏng vùng nội dung của shell: padding 24px (SH-06).
  decorators: [
    (Story) => (
      <div className="p-6">
        <Story />
      </div>
    ),
  ],
  args: base,
} satisfies Meta<typeof DataGrid<Row>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = {
  args: { gridId: 'story-empty', fetcher: () => Promise.resolve({ rows: [], totalCount: 0 }) },
};
export const ServerError: Story = {
  args: {
    gridId: 'story-error',
    fetcher: () =>
      Promise.reject(
        new ApiError({
          category: 'server',
          safeMessage: 'x',
          correlationId: 'req-7f3a9c',
          retryable: true,
          outcome: 'failed',
        }),
      ),
  },
};
export const Forbidden: Story = {
  args: {
    gridId: 'story-forbidden',
    fetcher: () =>
      Promise.reject(
        new ApiError({
          category: 'forbidden',
          safeMessage: 'x',
          correlationId: 'req-1',
          retryable: false,
          outcome: 'failed',
        }),
      ),
  },
};
