import { lazy, Suspense, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { downloadCsv, MOCK_WATERMARK, toCsv } from '@/foundation/enterprise/grid';
import { useFormat } from '@/foundation/platform/i18n';
import { isMockMode } from '@/foundation/platform/mode';
import { LoadState } from '@/foundation/templates';
import { Button } from '@/foundation/ui/action/Button';
import { Card } from '@/foundation/ui/display/Card';
import { cardCls } from '@/foundation/ui/display/cardStyles';
import { Skeleton } from '@/foundation/ui/display/Skeleton';
import { RadioGroup } from '@/foundation/ui/input/RadioGroup';
import { PERIODS, reportsService, type Period } from '../api';
import { reportRows, topSlices, type ReportRow } from './reportRows';

const Chart = lazy(() => import('@/foundation/ui/display/Chart'));

/** /reports: chọn kỳ, 3 biểu đồ, bảng số liệu, xuất CSV (design §5.5). Kỳ nằm trên URL để chia sẻ link. */
export default function ReportsPage() {
  const { t } = useTranslation('reports');
  const fmt = useFormat();
  const [params, setParams] = useSearchParams();
  const raw = params.get('period');
  const period: Period = (PERIODS as readonly string[]).includes(raw ?? '')
    ? (raw as Period)
    : 'month';
  const q = useQuery({
    queryKey: ['reports', period],
    queryFn: ({ signal }) => reportsService.get(period, signal),
  });

  const bucketLabel = useMemo(() => {
    const day = new Intl.DateTimeFormat(fmt.locale, {
      day: 'numeric',
      month: 'numeric',
      timeZone: 'UTC',
    });
    const month = new Intl.DateTimeFormat(fmt.locale, {
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    });
    return (key: string) =>
      key.length === 10
        ? day.format(new Date(`${key}T00:00:00Z`))
        : month.format(new Date(`${key}-01T00:00:00Z`));
  }, [fmt.locale]);
  const rows: ReportRow[] = q.data ? reportRows(q.data, t) : [];

  const exportCsv = () => {
    const csv = toCsv(
      rows,
      [
        { id: 'metric', header: t('table.metric'), type: 'text', accessor: (r) => r.metric },
        { id: 'group', header: t('table.group'), type: 'text', accessor: (r) => r.group },
        { id: 'value', header: t('table.value'), type: 'number', accessor: (r) => r.value },
      ],
      isMockMode ? MOCK_WATERMARK : undefined,
    );
    downloadCsv(`reports-${period}-${q.data!.to.slice(0, 10)}.csv`, csv);
  };

  const chart = (
    title: string,
    kind: 'area' | 'donut',
    data: { label: string; value: number }[],
  ) => (
    <Suspense fallback={<Skeleton className="h-64" />}>
      <Chart
        kind={kind}
        title={title}
        data={data}
        valueFormat={(n) => fmt.number(n)}
        emptyLabel={t('chartEmpty')}
      />
    </Suspense>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-text text-xl font-semibold">{t('title')}</h1>
        <div className="flex flex-wrap items-end gap-4">
          <RadioGroup
            label={t('period.label')}
            className="[&>div]:flex-row [&>div]:flex-wrap [&>div]:gap-4"
            value={period}
            onValueChange={(v) => setParams({ period: v }, { replace: true })}
            options={PERIODS.map((p) => ({ value: p, label: t(`period.${p}`) }))}
          />
          <Button variant="secondary" disabled={!q.data} onClick={exportCsv}>
            <Download aria-hidden className="size-4" />
            {t('export')}
          </Button>
        </div>
      </div>
      <LoadState
        ns="reports"
        loading={q.isPending}
        error={q.error}
        onRetry={() => void q.refetch()}
      >
        {q.data && (
          <>
            <p className="text-text-secondary text-sm">
              {t('range', { from: fmt.date(q.data.from), to: fmt.date(q.data.to) })}
            </p>
            <div className="grid items-start gap-4 lg:grid-cols-2">
              <Card title={t('metric.newUsers')} className="lg:col-span-2">
                {chart(
                  t('metric.newUsers'),
                  'area',
                  q.data.newUsers.map((b) => ({ label: bucketLabel(b.key), value: b.count })),
                )}
              </Card>
              <Card title={t('metric.productsByCategory')}>
                {chart(
                  t('metric.productsByCategory'),
                  'donut',
                  q.data.productsByCategory.map((b) => ({
                    label: t(`category.${b.key}`, { defaultValue: b.key }),
                    value: b.count,
                  })),
                )}
              </Card>
              {q.data.actionsByType && (
                <Card title={t('metric.actionsByType')}>
                  {chart(
                    t('metric.actionsByType'),
                    'donut',
                    topSlices(
                      q.data.actionsByType.map((b) => ({
                        label: t(`action.${b.key}`, { defaultValue: b.key }),
                        value: b.count,
                      })),
                      t('other'),
                    ),
                  )}
                </Card>
              )}
            </div>
            <section aria-labelledby="report-table" className={cardCls}>
              <h2
                id="report-table"
                className="text-text border-border border-b px-4 py-3 text-base font-semibold"
              >
                {t('table.title')}
              </h2>
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="report-table"
                className="overflow-x-auto"
              >
                <table className="w-full text-sm">
                  <caption className="sr-only">{t('table.title')}</caption>
                  <thead>
                    <tr className="bg-surface-muted border-border border-b text-left">
                      <th scope="col" className="px-4 py-2 font-semibold">
                        {t('table.metric')}
                      </th>
                      <th scope="col" className="px-4 py-2 font-semibold">
                        {t('table.group')}
                      </th>
                      <th scope="col" className="px-4 py-2 text-right font-semibold">
                        {t('table.value')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr
                        key={`${r.metric}|${r.group}`}
                        className="border-border border-b last:border-b-0"
                      >
                        <td className="px-4 py-2">{r.metric}</td>
                        <td className="px-4 py-2">{r.group}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{fmt.number(r.value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </LoadState>
    </div>
  );
}
