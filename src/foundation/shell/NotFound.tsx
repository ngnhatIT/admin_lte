import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '../ui/feedback/ErrorState';
import type { RouteHandle } from '../platform/registry';

export function NotFound() {
  const { t } = useTranslation('shell');
  return (
    <ErrorState
      title={t('notFound.title')}
      description={t('notFound.description')}
      actions={
        <Link
          to="/"
          className="border-control-border bg-surface text-text hover:bg-surface-muted inline-flex min-h-10 items-center rounded-lg border px-4 text-sm font-medium"
        >
          {t('notFound.back')}
        </Link>
      }
    />
  );
}

const handle: RouteHandle = { breadcrumb: { namespace: 'shell', key: 'notFound.crumb' } };
/** Đặt cuối cùng trong route con của AppShell. */
export const notFoundRoute = { path: '*', element: <NotFound />, handle };
