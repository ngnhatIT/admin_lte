// Danh sách sản phẩm (chỉ đọc): module thứ hai dùng lại DataGrid, chứng minh thêm module không sửa shell (AC-17).
import { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { useFlashNotice } from '@/foundation/platform/useFlashNotice';
import { Alert } from '@/foundation/ui/feedback/Alert';
import { Authorized } from '@/foundation/platform/auth';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { useTranslation } from 'react-i18next';
import { DataGrid, type GridColumn, type GridFetcher } from '@/foundation/enterprise/grid';
import { StatusBadge } from '@/foundation/ui/display/StatusBadge';
import { productsService } from '../../api/products.service';
import {
  PRODUCT_CATEGORIES,
  type Product,
  type ProductCategory,
  type ProductStatus,
} from '../../api/types';

const STATUSES: ProductStatus[] = ['active', 'discontinued'];

const fetcher: GridFetcher<Product> = async (q, signal) => {
  const page = await productsService.list(
    {
      search: q.search,
      category: (q.filters.category as ProductCategory | undefined) || undefined,
      status: (q.filters.status as ProductStatus | undefined) || undefined,
      sort: q.sort.map((s) => `${s.id}:${s.desc ? 'desc' : 'asc'}`).join(',') || undefined,
      page: q.page,
      pageSize: q.pageSize,
    },
    signal,
  );
  return { rows: page.rows, totalCount: page.pageInfo.totalCount };
};

export default function ProductsListPage() {
  const { t, i18n } = useTranslation('products');

  const columns = useMemo<GridColumn<Product>[]>(
    () => [
      {
        id: 'sku',
        header: t('columns.sku'),
        type: 'code',
        accessor: (p) => p.sku,
        sortable: true,
        required: true,
        width: 140,
      },
      {
        id: 'name',
        header: t('columns.name'),
        type: 'text',
        accessor: (p) => p.name,
        sortable: true,
        required: true,
        maxWidth: 320,
        cell: (p) => (
          <Link
            to={`/products/${encodeURIComponent(p.id)}`}
            title={p.name}
            className="text-primary-text block truncate rounded-sm hover:underline"
          >
            {p.name}
          </Link>
        ),
      },
      {
        id: 'category',
        header: t('columns.category'),
        type: 'enum',
        accessor: (p) => p.category,
        sortable: true,
        cell: (p) => t(`category.${p.category}`),
      },
      {
        id: 'price',
        header: t('columns.price'),
        type: 'decimal',
        accessor: (p) => p.price,
        sortable: true,
      },
      {
        id: 'stock',
        header: t('columns.stock'),
        type: 'number',
        accessor: (p) => p.stock,
        sortable: true,
      },
      {
        id: 'status',
        header: t('columns.status'),
        type: 'enum',
        accessor: (p) => p.status,
        sortable: true,
        cell: (p) => (
          <StatusBadge tone={p.status === 'active' ? 'success' : 'neutral'}>
            {t(`status.${p.status}`)}
          </StatusBadge>
        ),
      },
      {
        id: 'createdAt',
        header: t('columns.createdAt'),
        type: 'datetime',
        accessor: (p) => p.createdAt,
        sortable: true,
        defaultVisible: false,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, i18n.language],
  );

  const filters = useMemo(
    () => [
      {
        id: 'category',
        label: t('grid.filterCategory'),
        options: PRODUCT_CATEGORIES.map((c) => ({ value: c, label: t(`category.${c}`) })),
      },
      {
        id: 'status',
        label: t('grid.filterStatus'),
        options: STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, i18n.language],
  );

  const notice = useFlashNotice<'deleted'>();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('title')}</h1>
      {notice && <Alert tone="success">{t(`detail.notice.${notice}`)}</Alert>}
      <DataGrid<Product>
        gridId="products"
        caption={t('grid.caption')}
        urlSync
        columns={columns}
        fetcher={fetcher}
        getRowId={(p) => p.id}
        getRowLabel={(p) => p.name}
        filters={filters}
        toolbarActions={
          <Authorized permission="products.create">
            {() => (
              <Link to="/products/new" className={buttonClasses('primary', 'md', false)}>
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
