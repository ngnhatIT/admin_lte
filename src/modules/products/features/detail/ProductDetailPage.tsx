// Chi tiết sản phẩm (chỉ đọc, spec §1.3 P0): dải số liệu chính, mô tả, lịch sử và sản phẩm cùng nhóm.
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { isApiError } from '@/foundation/platform/api';
import { useFlashNotice } from '@/foundation/platform/useFlashNotice';
import { useToast } from '@/foundation/ui/feedback/Toast';
import { Button } from '@/foundation/ui/action/Button';
import { OutcomeBanner } from '@/foundation/ui/feedback/OutcomeBanner';
import { AlertDialog } from '@/foundation/ui/overlay/AlertDialog';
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
  const toast = useToast();
  useFlashNotice<'created' | 'updated'>((n) =>
    toast.show({ tone: 'success', title: t(`detail.notice.${n}`) }),
  );
  const q = useQuery({
    queryKey: ['products', id],
    queryFn: ({ signal }) => productsService.get(id, signal),
    gcTime: 0,
    staleTime: 0,
  });
  const p = q.data;
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [outcome, setOutcome] = useState<{ kind: 'failed' | 'unknown'; reference?: string } | null>(
    null,
  );
  const [checking, setChecking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // P0-4 (PC-25, FM-18): đang xóa hoặc chưa rõ kết quả thì không cho xóa lần nữa.
  const busy = deleting || outcome?.kind === 'unknown';
  const done = () => {
    qc.removeQueries({ queryKey: ['products'] });
    void qc.invalidateQueries({ queryKey: ['lookup'] }); // Yêu thích/Gần đây bỏ bản ghi đã xóa
    void navigate('/products', { replace: true, state: { notice: 'deleted' } });
  };
  // UX-05/PC-25: mất kết quả thì không tự xóa lại; chỉ cho đọc kiểm tra bản ghi còn không.
  const remove = async () => {
    if (busy) return;
    setDeleting(true);
    setOutcome(null);
    try {
      await productsService.remove(id);
      done();
    } catch (e) {
      setOutcome({
        kind: isApiError(e) && e.outcome === 'unknown' ? 'unknown' : 'failed',
        reference: isApiError(e) ? e.correlationId : undefined,
      });
    } finally {
      setDeleting(false);
    }
  };
  const check = async () => {
    setChecking(true);
    try {
      await productsService.get(id);
      setOutcome({ kind: 'failed' });
    } catch (e) {
      if (isApiError(e) && e.category === 'not-found') done();
    } finally {
      setChecking(false);
    }
  };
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
              shortcut={{ type: 'products', id: p.id }}
              actions={
                <>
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
                  <Authorized permission="products.create">
                    {() => (
                      <Link
                        to={`/products/new?from=${encodeURIComponent(p.id)}`}
                        className={buttonClasses('secondary', 'md', false)}
                      >
                        {t('detail.duplicate')}
                      </Link>
                    )}
                  </Authorized>
                  <Authorized permission="products.delete">
                    {() => (
                      <Button variant="danger" disabled={busy} onClick={() => setConfirmOpen(true)}>
                        {t('detail.delete')}
                      </Button>
                    )}
                  </Authorized>
                </>
              }
            />
            {outcome?.kind === 'failed' && (
              <Alert tone="danger" title={t('detail.deleteFailedTitle')}>
                {t('detail.deleteFailedBody')}
                {outcome.reference && (
                  <>
                    {' '}
                    {t('load.reference')}: <code className="font-mono">{outcome.reference}</code>
                  </>
                )}
              </Alert>
            )}
            {outcome?.kind === 'unknown' && (
              <OutcomeBanner
                title={t('detail.unknownTitle')}
                message={t('detail.unknownBody')}
                reference={outcome.reference ?? ''}
                referenceLabel={t('load.reference')}
                actions={
                  <Button size="sm" loading={checking} onClick={() => void check()}>
                    {t('detail.check')}
                  </Button>
                }
              />
            )}
            <AlertDialog
              open={confirmOpen}
              onOpenChange={setConfirmOpen}
              tone="danger"
              title={t('detail.deleteTitle', { name: p.name })}
              description={t('detail.deleteDescription')}
              confirmLabel={t('detail.deleteConfirm')}
              cancelLabel={t('detail.cancel')}
              confirmText={p.sku}
              confirmTextLabel={t('detail.deleteTypeSku', { sku: p.sku })}
              onConfirm={() => void remove()}
            />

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
                    // Chỉ mời "Xem tất cả" khi còn ít nhất một sản phẩm khác cùng nhóm.
                    more={
                      peers.data.pageInfo.totalCount > 1
                        ? {
                            to: `/products?f.category=${p.category}`,
                            label: t('detail.related.all', {
                              count: peers.data.pageInfo.totalCount - 1,
                            }),
                          }
                        : undefined
                    }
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
