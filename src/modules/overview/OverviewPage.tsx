// Overview V2 (V2-05): ô số, biểu đồ, hoạt động gần đây, người dùng mới. Mỗi khối chỉ hiện khi backend
// trả phần dữ liệu tương ứng (không có quyền thì không có khung rỗng) và lỗi riêng từng khối (AC-13).
import { lazy, Suspense, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Ban,
  ChartArea,
  ChartPie,
  Check,
  History,
  Lock,
  LogIn,
  LogOut,
  Package,
  Pencil,
  Plus,
  Send,
  Trash2,
  UserPlus,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { isApiError } from '@/foundation/platform/api';
import { useAuthorization } from '@/foundation/platform/auth';
import { DEFAULT_TIME_ZONE, useFormat } from '@/foundation/platform/i18n';
import { faultPoint } from '@/foundation/platform/faults';
import { useQuickActions } from '@/foundation/platform/registry';
import { Button } from '@/foundation/ui/action/Button';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { Avatar } from '@/foundation/ui/display/Avatar';
import { Card, type CardProps } from '@/foundation/ui/display/Card';
import { EmptyState } from '@/foundation/ui/display/EmptyState';
import { Skeleton } from '@/foundation/ui/display/Skeleton';
import { StatBox, type StatBoxProps } from '@/foundation/ui/display/StatBox';
import { Timeline } from '@/foundation/ui/display/Timeline';
import type { StatBoxTone } from '@/foundation/ui/display/solidTones';
import { useDelayedVisible } from '@/foundation/ui/display/useDelayedVisible';
import { ErrorBoundary } from '@/foundation/ui/feedback/ErrorBoundary';
import { ErrorState } from '@/foundation/ui/feedback/ErrorState';
import { overviewService, type OverviewData } from './api';

// Recharts chỉ nạp khi Tổng quan có biểu đồ (initial JS ≤300 KiB, §8.4).
const Chart = lazy(() => import('@/foundation/ui/display/Chart'));

const ACTION: Record<string, { icon: LucideIcon; tone: StatBoxTone }> = {
  'sign-in': { icon: LogIn, tone: 'primary' },
  'sign-out': { icon: LogOut, tone: 'primary' },
  create: { icon: Plus, tone: 'success' },
  update: { icon: Pencil, tone: 'info' },
  delete: { icon: Trash2, tone: 'danger' },
  lock: { icon: Lock, tone: 'warning' },
  submit: { icon: Send, tone: 'info' },
  approve: { icon: Check, tone: 'success' },
  reject: { icon: X, tone: 'danger' },
  cancel: { icon: Ban, tone: 'warning' },
};
const linkCls = 'text-primary-text text-sm hover:underline';

function Stat({ id, to, ...box }: { id: string; to: string } & Omit<StatBoxProps, 'linkLabel'>) {
  const { t } = useTranslation('overview');
  faultPoint(id);
  return (
    <Link to={to} className="block h-full rounded-lg">
      <StatBox {...box} linkLabel={t('more')} />
    </Link>
  );
}

function Block({ id, ...card }: { id: string } & CardProps) {
  const { t } = useTranslation('overview');
  faultPoint(id);
  return (
    <Card
      collapseLabel={t('card.collapse')}
      expandLabel={t('card.expand')}
      maximizeLabel={t('card.maximize')}
      {...card}
    />
  );
}

function Recent({ items }: { items: NonNullable<OverviewData['recent']> }) {
  const { t } = useTranslation('overview');
  const fmt = useFormat();
  const { can } = useAuthorization();
  // U8: nhóm ngày theo cùng múi giờ với fmt.dateTime (fmt.date chỉ đọc phần YYYY-MM-DD của chuỗi).
  const localDay = new Intl.DateTimeFormat('en-CA', { timeZone: DEFAULT_TIME_ZONE });
  return (
    <Timeline
      items={items.map((e) => {
        const date = fmt.date(localDay.format(new Date(e.at)));
        const a = ACTION[e.action] ?? { icon: History, tone: 'info' as const };
        return {
          id: e.id,
          group: date,
          // Giờ = phần còn lại sau ngày của chuỗi ngày-giờ đã định dạng theo locale.
          time: fmt
            .dateTime(e.at)
            .replace(date, '')
            .replace(/^[,\s]+/, ''),
          icon: a.icon,
          tone: e.result === 'success' ? a.tone : e.result === 'denied' ? 'warning' : 'danger',
          content: (
            <span className="break-words">
              {e.actor} · {t(`recent.action.${e.action}`, { defaultValue: e.action })}
              {e.resourceRef && (
                <>
                  {` · ${t(`recent.resource.${e.resourceType}`, { defaultValue: e.resourceType })} `}
                  {can('audit.read') ? (
                    <Link
                      to={`/audit?q=${encodeURIComponent(e.resourceRef)}`}
                      // Link nằm giữa dòng chữ: luôn gạch chân, không chỉ khác màu (WCAG 1.4.1).
                      className="text-primary-text underline"
                    >
                      {e.resourceRef}
                    </Link>
                  ) : (
                    e.resourceRef
                  )}
                </>
              )}
              {e.result !== 'success' && (
                <span className={e.result === 'failed' ? 'text-danger-fg' : 'text-warning-fg'}>
                  {' '}
                  · {t(`recent.result.${e.result}`)}
                </span>
              )}
            </span>
          ),
        };
      })}
    />
  );
}

export default function OverviewPage() {
  const { t } = useTranslation('overview');
  const fmt = useFormat();
  const { can } = useAuthorization();
  const actions = useQuickActions();
  const q = useQuery({
    queryKey: ['overview'],
    queryFn: ({ signal }) => overviewService.get(signal),
    gcTime: 0,
  });
  const showSkeleton = useDelayedVisible(q.isPending);
  // REL-02: mỗi khối là một vùng lỗi độc lập; một khối lỗi không làm mất các khối và link nhanh còn lại.
  const guarded = (node: ReactNode) => (
    <ErrorBoundary
      title={t('widgetError')}
      description={t('errorHint')}
      retryLabel={t('retry')}
      referenceLabel={t('reference')}
    >
      {node}
    </ErrorBoundary>
  );

  if (q.isPending) {
    return showSkeleton ? (
      <div aria-busy="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
    ) : (
      <p role="status" className="sr-only">
        {t('loading')}
      </p>
    );
  }
  if (q.error) {
    const api = isApiError(q.error) ? q.error : null;
    return (
      <ErrorState
        title={t('error')}
        description={t('errorHint')}
        reference={api?.correlationId}
        referenceLabel={t('reference')}
        actions={<Button onClick={() => void q.refetch()}>{t('retry')}</Button>}
      />
    );
  }
  const d = q.data;
  if (!d?.users && !d?.products && !d?.recent)
    return <EmptyState variant="empty" title={t('empty')} />;

  const num = (n: number) => fmt.number(n);
  const months = d.users?.byMonth;
  const categories = d.products?.byCategory;
  const monthLabel = new Intl.DateTimeFormat(fmt.locale, {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  });
  const chartFallback = <Skeleton className="h-64" />;
  // Tổng quan là tóm tắt; chi tiết theo kỳ nằm ở Báo cáo (chỉ mời khi có quyền, PC-10).
  const reportsLink = can('reports.read') && (
    <Link to="/reports" className={linkCls}>
      {t('chart.report')}
    </Link>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-text text-xl font-semibold">{t('title')}</h1>
        {actions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {actions.map((a) => (
              <Link key={a.id} to={a.to} className={buttonClasses('primary', 'md', false)}>
                {t(a.labelKey, { ns: a.namespace })}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {d.users && (
          <>
            {guarded(
              <Stat
                id="overview.users"
                to="/users"
                tone="info"
                icon={Users}
                value={num(d.users.total)}
                label={t('stat.users')}
              />,
            )}
            {guarded(
              <Stat
                id="overview.locked"
                to="/users?f.status=locked"
                tone="danger"
                icon={Lock}
                value={num(d.users.locked)}
                label={t('stat.locked')}
              />,
            )}
          </>
        )}
        {d.products && (
          <>
            {guarded(
              <Stat
                id="overview.products"
                to="/products"
                tone="success"
                icon={Package}
                value={num(d.products.total)}
                label={t('stat.products')}
              />,
            )}
            {d.products.discontinued !== undefined &&
              guarded(
                <Stat
                  id="overview.discontinued"
                  to="/products?f.status=discontinued"
                  tone="warning"
                  icon={Ban}
                  value={num(d.products.discontinued)}
                  label={t('stat.discontinued')}
                />,
              )}
          </>
        )}
      </div>

      {(months || categories) && (
        <div className="grid gap-4 xl:grid-cols-3">
          {months &&
            guarded(
              <Block
                id="overview.chart.users"
                className="xl:col-span-2"
                title={t('chart.usersByMonth')}
                icon={ChartArea}
                tools={reportsLink}
                collapsible
                maximizable
              >
                <Suspense fallback={chartFallback}>
                  <Chart
                    kind="area"
                    title={t('chart.usersByMonth')}
                    valueFormat={num}
                    emptyLabel={t('chart.empty')}
                    data={months.map((m) => ({
                      label: monthLabel.format(new Date(`${m.month}-01T00:00:00Z`)),
                      value: m.count,
                    }))}
                  />
                </Suspense>
              </Block>,
            )}
          {categories &&
            guarded(
              <Block
                id="overview.chart.products"
                title={t('chart.productsByCategory')}
                icon={ChartPie}
                tools={reportsLink}
                collapsible
                maximizable
              >
                <Suspense fallback={chartFallback}>
                  <Chart
                    kind="donut"
                    title={t('chart.productsByCategory')}
                    valueFormat={num}
                    emptyLabel={t('chart.empty')}
                    data={categories.map((c) => ({
                      label: t(`category.${c.category}`, { defaultValue: c.category }),
                      value: c.count,
                    }))}
                  />
                </Suspense>
              </Block>,
            )}
        </div>
      )}

      {(d.recent || d.users?.newest) && (
        <div className="grid gap-4 xl:grid-cols-3">
          {d.recent &&
            guarded(
              <Block
                id="overview.recent"
                className="xl:col-span-2"
                title={t('recent.title')}
                icon={History}
                collapsible
                tools={
                  <Link to="/audit" className={linkCls}>
                    {t('recent.all')}
                  </Link>
                }
              >
                <Recent items={d.recent} />
              </Block>,
            )}
          {d.users?.newest &&
            guarded(
              <Block id="overview.newest" title={t('newest.title')} icon={UserPlus} collapsible>
                <ul className="flex flex-col gap-3">
                  {d.users.newest.map((u) => (
                    <li key={u.id} className="flex min-w-0 items-center gap-3">
                      <Avatar name={u.name} />
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/users/${u.id}`}
                          title={u.name}
                          className="text-primary-text block truncate text-sm font-medium hover:underline"
                        >
                          {u.name}
                        </Link>
                        <p className="text-text-secondary text-xs tabular-nums">
                          {fmt.date(u.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </Block>,
            )}
        </div>
      )}
    </div>
  );
}
