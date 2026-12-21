// Chi tiết Đơn mua hàng: đầu đơn, thao tác theo trạng thái, bảng dòng hàng có tiền (PO-R01…R12).
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuthorization } from '@/foundation/platform/auth';
import { EMPTY, useFormat } from '@/foundation/platform/i18n';
import { useFlashNotice } from '@/foundation/platform/useFlashNotice';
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
import type { PurchaseOrder, TransitionAction } from '../../api/types';
import { STATUS_TONE } from '../_shared/statusTone';
import { TransitionBar } from './TransitionBar';

type Notice = 'created' | 'updated' | TransitionAction;

export default function PurchaseOrderDetailPage() {
  const { t } = useTranslation('purchaseOrders');
  const fmt = useFormat();
  const { can } = useAuthorization();
  const qc = useQueryClient();
  const { id = '' } = useParams();
  const navNotice = useFlashNotice<Notice>();
  const [notice, setNotice] = useState<Notice | null>(null);
  const q = useQuery({
    queryKey: ['purchaseOrders', id],
    queryFn: ({ signal }) => purchaseOrdersService.get(id, signal),
    gcTime: 0,
    staleTime: 0,
  });
  const o = q.data;
  useTabLabel(o?.code);
  const money = (v: string) => fmt.currency(v, o?.currency ?? 'USD');
  const shown = notice ?? navNotice;

  const done = (saved: PurchaseOrder, action: TransitionAction) => {
    qc.setQueryData(['purchaseOrders', id], saved);
    void qc.invalidateQueries({ queryKey: ['purchaseOrders'], exact: false, refetchType: 'none' });
    setNotice(action);
  };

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
              shortcut={{ type: 'purchase-orders', id: o.id }}
              actions={
                o.actions.includes('edit') && (
                  <Link
                    to={`/purchase-orders/${encodeURIComponent(o.id)}/edit`}
                    className={buttonClasses('secondary', 'md', false)}
                  >
                    {t('detail.edit')}
                  </Link>
                )
              }
            />
            {shown && <Alert tone="success">{t(`detail.notice.${shown}`)}</Alert>}
            {o.status === 'rejected' && o.rejectionReason && (
              <Alert tone="danger" title={t('detail.rejectedTitle', { name: o.decidedBy ?? '' })}>
                {o.rejectionReason}
              </Alert>
            )}
            <TransitionBar
              order={o}
              onDone={done}
              reload={async () => (await q.refetch({ throwOnError: true })).data}
            />
            <FactStrip
              facts={[
                {
                  label: t('fields.status'),
                  value: (
                    <StatusBadge tone={STATUS_TONE[o.status]}>
                      {t(`status.${o.status}`)}
                    </StatusBadge>
                  ),
                },
                { label: t('totals.total'), value: money(o.total) },
                { label: t('fields.lineCount'), value: fmt.number(o.lines.length) },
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
                              {t('lines.no')}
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
                            <th scope="col" className="px-4 py-2 text-right font-semibold">
                              {t('lines.unitPrice')}
                            </th>
                            <th scope="col" className="px-4 py-2 text-right font-semibold">
                              {t('lines.taxRate')}
                            </th>
                            <th scope="col" className="px-4 py-2 text-right font-semibold">
                              {t('lines.tax')}
                            </th>
                            <th scope="col" className="px-4 py-2 text-right font-semibold">
                              {t('lines.amount')}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {o.lines.map((l, i) => (
                            <tr key={l.sku} className="border-border border-b">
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
                              <td className="px-4 py-2">{l.unit ?? EMPTY}</td>
                              <td className="px-4 py-2 text-right tabular-nums">
                                {fmt.number(l.unitPrice)}
                              </td>
                              <td className="px-4 py-2 text-right tabular-nums">
                                {fmt.percent(l.taxRate, 'percent')}
                              </td>
                              <td className="px-4 py-2 text-right tabular-nums">{money(l.tax)}</td>
                              <td className="px-4 py-2 text-right tabular-nums">
                                {money(l.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          {(
                            [
                              ['subtotal', o.subtotal],
                              ['tax', o.taxTotal],
                              ['total', o.total],
                            ] as const
                          ).map(([k, v]) => (
                            <tr key={k} className={k === 'total' ? 'font-semibold' : undefined}>
                              <th
                                scope="row"
                                colSpan={8}
                                className="px-4 py-2 text-right font-normal"
                              >
                                {t(`totals.${k}`)}
                              </th>
                              <td className="px-4 py-2 text-right tabular-nums">{money(v)}</td>
                            </tr>
                          ))}
                        </tfoot>
                      </table>
                    </div>
                  </section>
                  <DetailSection title={t('detail.info')}>
                    <FieldList
                      rows={[
                        { label: t('fields.note'), value: o.note },
                        { label: t('fields.createdBy'), value: o.createdBy },
                        { label: t('fields.createdAt'), value: fmt.dateTime(o.createdAt) },
                        {
                          label: t('fields.submittedAt'),
                          value: o.submittedAt ? fmt.dateTime(o.submittedAt) : null,
                        },
                        { label: t('fields.decidedBy'), value: o.decidedBy },
                        {
                          label: t('fields.decidedAt'),
                          value: o.decidedAt ? fmt.dateTime(o.decidedAt) : null,
                        },
                        ...(o.status === 'cancelled'
                          ? [{ label: t('fields.cancelReason'), value: o.cancelReason }]
                          : []),
                        { label: t('fields.updatedAt'), value: fmt.dateTime(o.updatedAt) },
                      ]}
                    />
                  </DetailSection>
                  {can('audit.read') && (
                    <DetailSection title={t('detail.activity')}>
                      <AuditTimeline
                        key={o.updatedAt}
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
