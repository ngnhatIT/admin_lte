// Chi tiết sản phẩm (chỉ đọc, spec §1.3 P0): dải số liệu chính, mô tả, lịch sử và sản phẩm cùng nhóm.
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useParams } from 'react-router';
import { useTabLabel } from '@/foundation/shell';
import { Authorized } from '@/foundation/platform/auth';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { Alert } from '@/foundation/ui/feedback/Alert';
import { useFormat } from '@/foundation/platform/i18n';
import {
  DetailSection,
  FactStrip,
  FieldList,
  LoadState,
  RecordHeader,
  RecordLayout,
  RelatedList,
} from '@/foundation/templates';
import { StatusBadge } from '@/foundation/ui/display/StatusBadge';
import { productsService } from '../../api/products.service';

export default function ProductDetailPage() {
  const { t } = useTranslation('products');
  const fmt = useFormat();
  const { id = '' } = useParams();
  const notice = (useLocation().state as { notice?: 'created' | 'updated' } | null)?.notice;
  const q = useQuery({
    queryKey: ['products', id],
    queryFn: ({ signal }) => productsService.get(id, signal),
    gcTime: 0,
    staleTime: 0,
  });
  const p = q.data;
  useTabLabel(p?.name);
  // Danh sách liên quan chỉ là phụ: lỗi thì ẩn khối này, không chặn trang chính.
  const peers = useQuery({
    queryKey: ['products', 'peers', p?.category],
    queryFn: ({ signal }) => productsService.list({ category: p?.category, pageSize: 25 }, signal),
    enabled: !!p,
  });

  return (
    <div className="flex flex-col gap-5">
      <LoadState
        ns="products"
        loading={q.isPending}
        error={q.error}
        onRetry={() => void q.refetch()}
      >
        {p && (
          <>
            <RecordHeader
              back={{ to: '/products', label: t('detail.back') }}
              title={p.name}
              code={p.sku}
              actions={
                <Authorized permission="products.update">
                  {() => (
                    <Link
                      to={`/products/${encodeURIComponent(p.id)}/edit`}
                      className={buttonClasses('secondary', 'md', false)}
                    >
                      {t('detail.edit')}
                    </Link>
                  )}
                </Authorized>
              }
            />
            {notice && <Alert tone="success">{t(`detail.notice.${notice}`)}</Alert>}

            <FactStrip
              facts={[
                { label: t('columns.price'), value: p.price },
                {
                  label: t('columns.stock'),
                  value: p.stock === null ? t('detail.stockNone') : fmt.number(p.stock),
                },
                { label: t('columns.category'), value: t(`category.${p.category}`) },
                {
                  label: t('columns.status'),
                  value: (
                    <StatusBadge tone={p.status === 'active' ? 'success' : 'neutral'}>
                      {t(`status.${p.status}`)}
                    </StatusBadge>
                  ),
                },
              ]}
            />

            <RecordLayout
              main={
                <>
                  <DetailSection title={t('detail.description')}>
                    <p className="text-text max-w-prose py-3 text-sm leading-relaxed">
                      {p.description ?? (
                        <span className="text-text-secondary">{t('detail.noDescription')}</span>
                      )}
                    </p>
                    <FieldList rows={[{ label: t('detail.unit'), value: p.unit }]} />
                  </DetailSection>
                  <DetailSection title={t('detail.history')}>
                    <FieldList
                      rows={[
                        { label: t('detail.created'), value: fmt.dateTime(p.createdAt) },
                        { label: t('detail.updated'), value: fmt.dateTime(p.updatedAt) },
                      ]}
                    />
                  </DetailSection>
                </>
              }
              aside={
                peers.data && (
                  <RelatedList
                    title={t('detail.related.title', { cat: t(`category.${p.category}`) })}
                    empty={t('detail.related.empty')}
                    items={peers.data.rows
                      .filter((r) => r.id !== p.id)
                      .slice(0, 5)
                      .map((r) => ({
                        id: r.id,
                        to: `/products/${encodeURIComponent(r.id)}`,
                        primary: r.name,
                        secondary: r.sku,
                      }))}
                    more={{
                      to: `/products?f.category=${p.category}`,
                      label: t('detail.related.all', { count: peers.data.pageInfo.totalCount - 1 }),
                    }}
                  />
                )
              }
            />
          </>
        )}
      </LoadState>
    </div>
  );
}
