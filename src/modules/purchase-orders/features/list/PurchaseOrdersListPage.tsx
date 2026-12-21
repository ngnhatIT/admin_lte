// Danh sách Đơn mua hàng: dùng lại DataGrid như Products; chế độ xem đã lưu, xuất CSV theo quyền purchase-orders.export (DG-17),
// duyệt/hủy hàng loạt (DG-14).
import { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  BulkConfirm,
  BulkOutcome,
  DataGrid,
  MOCK_WATERMARK,
  useBulk,
  type GridColumn,
  type GridFetcher,
  type SelectionApi,
} from '@/foundation/enterprise/grid';
import { Authorized, useAuthorization } from '@/foundation/platform/auth';
import { Button } from '@/foundation/ui/action/Button';
import { isMockMode } from '@/foundation/platform/mode';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { StatusBadge } from '@/foundation/ui/display/StatusBadge';
import { purchaseOrdersService } from '../../api/purchaseOrders.service';
import { useFormat } from '@/foundation/platform/i18n';
import { PO_STATUSES, type PurchaseOrder, type PurchaseOrderStatus } from '../../api/types';
import { STATUS_TONE } from '../_shared/statusTone';

const fetcher: GridFetcher<PurchaseOrder> = async (q, signal) => {
  const page = await purchaseOrdersService.list(
    {
      search: q.search,
      status: (q.filters.status as PurchaseOrderStatus | undefined) || undefined,
      sort: q.sort.map((s) => `${s.id}:${s.desc ? 'desc' : 'asc'}`).join(',') || undefined,
      page: q.page,
      pageSize: q.pageSize,
    },
    signal,
  );
  return { rows: page.rows, totalCount: page.pageInfo.totalCount };
};

export default function PurchaseOrdersListPage() {
  const { t, i18n } = useTranslation('purchaseOrders');
  const fmt = useFormat();
  const { can } = useAuthorization();
  const columns = useMemo<GridColumn<PurchaseOrder>[]>(
    () => [
      {
        id: 'code',
        header: t('fields.code'),
        type: 'code',
        accessor: (o) => o.code,
        sortable: true,
        required: true,
        width: 140,
        cell: (o) => (
          <Link
            to={`/purchase-orders/${encodeURIComponent(o.id)}`}
            className="text-primary-text rounded-sm font-mono hover:underline"
          >
            {o.code}
          </Link>
        ),
      },
      {
        id: 'supplier',
        header: t('fields.supplier'),
        type: 'text',
        accessor: (o) => o.supplier,
        sortable: true,
        required: true,
        maxWidth: 360,
      },
      {
        id: 'lines',
        header: t('fields.lineCount'),
        type: 'number',
        accessor: (o) => o.lines.length,
      },
      {
        id: 'total',
        header: t('totals.total'),
        type: 'decimal',
        accessor: (o) => o.total,
        sortable: true,
        align: 'right',
        cell: (o) => fmt.currency(o.total, o.currency),
      },
      {
        id: 'expectedDate',
        header: t('fields.expectedDate'),
        type: 'date',
        accessor: (o) => o.expectedDate,
        sortable: true,
      },
      {
        id: 'status',
        header: t('fields.status'),
        type: 'enum',
        accessor: (o) => o.status,
        exportValue: (o) => t(`status.${o.status}`),
        sortable: true,
        cell: (o) => (
          <StatusBadge tone={STATUS_TONE[o.status]}>{t(`status.${o.status}`)}</StatusBadge>
        ),
      },
      {
        id: 'createdAt',
        header: t('fields.createdAt'),
        type: 'datetime',
        accessor: (o) => o.createdAt,
        sortable: true,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, i18n.language, fmt],
  );

  const filters = useMemo(
    () => [
      {
        id: 'status',
        label: t('grid.filterStatus'),
        options: PO_STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, i18n.language],
  );

  const bulk = useBulk(purchaseOrdersService.bulk);
  const bulkActions = (selection: SelectionApi) => (
    <>
      <Authorized permission="purchase-orders.update">
        {({ disabled, describedBy }) => (
          <Button
            size="sm"
            disabled={disabled || bulk.blocked}
            aria-describedby={describedBy}
            onClick={() => bulk.ask('submit', selection)}
          >
            {t('bulk.submit')}
          </Button>
        )}
      </Authorized>
      <Authorized permission="purchase-orders.approve">
        {({ disabled, describedBy }) => (
          <Button
            size="sm"
            disabled={disabled || bulk.blocked}
            aria-describedby={describedBy}
            onClick={() => bulk.ask('approve', selection)}
          >
            {t('bulk.approve')}
          </Button>
        )}
      </Authorized>
      <Authorized permission="purchase-orders.update">
        {({ disabled, describedBy }) => (
          <Button
            size="sm"
            variant="danger"
            disabled={disabled || bulk.blocked}
            aria-describedby={describedBy}
            onClick={() => bulk.ask('cancel', selection)}
          >
            {t('bulk.cancel')}
          </Button>
        )}
      </Authorized>
    </>
  );
  // Cùng một lời mời ở thanh công cụ và ở trạng thái rỗng (§2.2.2); không có quyền tạo thì không hiện.
  const createLink = can('purchase-orders.create') ? (
    <Link to="/purchase-orders/new" className={buttonClasses('primary', 'md', false)}>
      <Plus aria-hidden className="size-4" />
      {t('create')}
    </Link>
  ) : undefined;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('title')}</h1>
      <BulkOutcome bulk={bulk} t={(k, o) => t(k, o ?? {})} />
      <DataGrid<PurchaseOrder>
        gridId="purchase-orders"
        caption={t('grid.caption')}
        urlSync
        savedViews
        columns={columns}
        fetcher={fetcher}
        getRowId={(o) => o.id}
        getRowLabel={(o) => o.code}
        filters={filters}
        bulkActions={
          can('purchase-orders.approve') || can('purchase-orders.update') ? bulkActions : undefined
        }
        reloadSignal={bulk.reloadSignal}
        exportAs={
          can('purchase-orders.export')
            ? {
                filename: 'purchase-orders.csv',
                watermark: isMockMode ? MOCK_WATERMARK : undefined,
              }
            : undefined
        }
        emptyTitle={t('grid.empty')}
        emptyAction={createLink}
        toolbarActions={createLink}
      />
      <BulkConfirm bulk={bulk} t={(k, o) => t(k, o ?? {})} />
    </div>
  );
}
