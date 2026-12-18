// Overview: số liệu mock và link nhanh. Tile là link tới danh sách tương ứng (không lặp lại menu — R-01).
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/foundation/platform/api';
import { useFormat } from '@/foundation/platform/i18n';
import { useQuickActions } from '@/foundation/platform/registry';
import { Button } from '@/foundation/ui/action/Button';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { EmptyState } from '@/foundation/ui/display/EmptyState';
import { Skeleton } from '@/foundation/ui/display/Skeleton';
import { useDelayedVisible } from '@/foundation/ui/display/useDelayedVisible';
import { ErrorState } from '@/foundation/ui/feedback/ErrorState';
import { overviewService } from './api';

function Tile({
  to,
  label,
  value,
  note,
}: {
  to: string;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <Link
      to={to}
      className="border-border bg-surface hover:bg-row-hover flex min-w-48 flex-1 flex-col gap-1 rounded-lg border p-4"
    >
      <span className="text-text-secondary text-sm">{label}</span>
      <span className="text-text text-2xl font-semibold tabular-nums">{value}</span>
      <span className="text-text-secondary text-sm">{note}</span>
    </Link>
  );
}

export default function OverviewPage() {
  const { t } = useTranslation('overview');
  const fmt = useFormat();
  const actions = useQuickActions();
  const q = useQuery({
    queryKey: ['overview'],
    queryFn: ({ signal }) => overviewService.get(signal),
    gcTime: 0,
  });
  const showSkeleton = useDelayedVisible(q.isPending);

  if (q.isPending) {
    return showSkeleton ? (
      <div aria-busy="true" className="flex gap-4">
        <Skeleton className="h-28 flex-1" />
        <Skeleton className="h-28 flex-1" />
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
  if (!d?.users && !d?.products) return <EmptyState variant="empty" title={t('empty')} />;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-text text-xl font-semibold">{t('title')}</h1>
      <div className="flex flex-wrap gap-4">
        {d.users && (
          <Tile
            to="/users"
            label={t('users.label')}
            value={fmt.number(d.users.total)}
            note={t('users.locked', { count: d.users.locked })}
          />
        )}
        {d.products && (
          <Tile
            to="/products"
            label={t('products.label')}
            value={fmt.number(d.products.total)}
            note={t('products.active', { count: d.products.active })}
          />
        )}
      </div>
      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {actions.map((a) => (
            <Link key={a.id} to={a.to} className={buttonClasses('secondary', 'md', false)}>
              {t(a.labelKey, { ns: a.namespace })}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
