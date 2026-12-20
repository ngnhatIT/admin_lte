// Danh sách Đơn mua hàng: dùng lại DataGrid như Products.
import { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DataGrid, type GridColumn, type GridFetcher } from '@/foundation/enterprise/grid';
import { Authorized } from '@/foundation/platform/auth';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { StatusBadge } from '@/foundation/ui/display/StatusBadge';
import { purchaseOrdersService } from '../../api/purchaseOrders.service';
import type { PurchaseOrder } from '../../api/types';

const fetcher: GridFetcher<PurchaseOrder> = async (q, signal) => {
  const page = await purchaseOrdersService.list(
    {
      search: q.search,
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
        cell: (o) => <StatusBadge tone="neutral">{t(`status.${o.status}`)}</StatusBadge>,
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
    [t, i18n.language],
  );

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('title')}</h1>
      <DataGrid<PurchaseOrder>
        gridId="purchase-orders"
        caption={t('grid.caption')}
        urlSync
        columns={columns}
        fetcher={fetcher}
        getRowId={(o) => o.id}
        getRowLabel={(o) => o.code}
        toolbarActions={
          <Authorized permission="purchaseOrders.create">
            {() => (
              <Link to="/purchase-orders/new" className={buttonClasses('primary', 'md', false)}>
                <Plus aria-hidden className="size-4" />
                {t('create')}
              </Link>
            )}
          </Authorized>
        }
      />
    </div>
  );
}
