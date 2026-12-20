// Chi tiết Đơn mua hàng: đầu đơn + bảng dòng hàng (không thành tiền, chờ D-09).
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Authorized, useAuthorization } from '@/foundation/platform/auth';
import { useFormat } from '@/foundation/platform/i18n';
import { useTabLabel } from '@/foundation/shell';
import {
  DetailSection,
  FactStrip,
  FieldList,
  LoadState,
  RecordHeader,
  RecordLayout,
} from '@/foundation/templates';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { cardCls } from '@/foundation/ui/display/cardStyles';
import { StatusBadge } from '@/foundation/ui/display/StatusBadge';
import { Alert } from '@/foundation/ui/feedback/Alert';
import { AuditTimeline } from '@/modules/audit';
import { purchaseOrdersService } from '../../api/purchaseOrders.service';

export default function PurchaseOrderDetailPage() {
  const { t } = useTranslation('purchaseOrders');
  const fmt = useFormat();
  const { can } = useAuthorization();
  const { id = '' } = useParams();
  const notice = (useLocation().state as { notice?: 'created' | 'updated' } | null)?.notice;
  const q = useQuery({
    queryKey: ['purchaseOrders', id],
    queryFn: ({ signal }) => purchaseOrdersService.get(id, signal),
    gcTime: 0,
    staleTime: 0,
  });
  const o = q.data;
  useTabLabel(o?.code);
  const totalQty = o?.lines.reduce((n, l) => n + l.quantity, 0) ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <LoadState
        ns="purchaseOrders"
        loading={q.isPending}
        error={q.error}
        onRetry={() => void q.refetch()}
      >
        {o && (
          <>
            <RecordHeader
              back={{ to: '/purchase-orders', label: t('detail.back') }}
              title={o.supplier}
              code={o.code}
              actions={
                <Authorized permission="purchaseOrders.update">
                  {() => (
                    <Link
                      to={`/purchase-orders/${encodeURIComponent(o.id)}/edit`}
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
                {
                  label: t('fields.status'),
                  value: <StatusBadge tone="neutral">{t(`status.${o.status}`)}</StatusBadge>,
                },
                { label: t('fields.lineCount'), value: fmt.number(o.lines.length) },
                { label: t('detail.totalQuantity'), value: fmt.number(totalQty) },
                {
                  label: t('fields.expectedDate'),
                  value: o.expectedDate ? fmt.date(o.expectedDate) : t('detail.none'),
                },
              ]}
            />
            <RecordLayout
              main={
                <>
                  <section aria-labelledby="po-lines" className={cardCls}>
                    <h2
                      id="po-lines"
                      className="text-text border-border border-b px-4 py-3 text-base font-semibold"
                    >
                      {t('lines.title')}
                    </h2>
                    <div
                      tabIndex={0}
                      role="region"
                      aria-labelledby="po-lines"
                      className="overflow-x-auto"
                    >
                      <table className="w-full text-sm">
                        <caption className="sr-only">{t('lines.title')}</caption>
                        <thead>
                          <tr className="bg-surface-muted border-border border-b text-left">
                            <th scope="col" className="w-12 px-4 py-2 font-semibold">
                              #
                            </th>
                            <th scope="col" className="px-4 py-2 font-semibold">
                              {t('lines.sku')}
                            </th>
                            <th scope="col" className="px-4 py-2 font-semibold">
                              {t('lines.product')}
                            </th>
                            <th scope="col" className="px-4 py-2 text-right font-semibold">
                              {t('lines.quantity')}
                            </th>
                            <th scope="col" className="px-4 py-2 font-semibold">
                              {t('lines.unit')}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {o.lines.map((l, i) => (
                            <tr key={l.sku} className="border-border border-b last:border-b-0">
                              <td className="text-text-secondary px-4 py-2 tabular-nums">
                                {i + 1}
                              </td>
                              <td className="px-4 py-2 font-mono">{l.sku}</td>
                              <td className="px-4 py-2">
                                {l.productName ?? (
                                  <span className="text-text-secondary">{t('lines.missing')}</span>
                                )}
                              </td>
                              <td className="px-4 py-2 text-right tabular-nums">
                                {fmt.number(l.quantity)}
                              </td>
                              <td className="px-4 py-2">{l.unit ?? '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                  <DetailSection title={t('detail.info')}>
                    <FieldList
                      rows={[
                        { label: t('fields.note'), value: o.note },
                        { label: t('fields.createdBy'), value: o.createdBy },
                        { label: t('fields.createdAt'), value: fmt.dateTime(o.createdAt) },
                        { label: t('fields.updatedAt'), value: fmt.dateTime(o.updatedAt) },
                      ]}
                    />
                  </DetailSection>
                  {can('audit.read') && (
                    <DetailSection title={t('detail.activity')}>
                      <AuditTimeline
                        source={{
                          kind: 'record',
                          resourceType: 'purchaseOrders',
                          resourceRef: o.code,
                        }}
                      />
                    </DetailSection>
                  )}
                </>
              }
            />
          </>
        )}
      </LoadState>
    </div>
  );
}
