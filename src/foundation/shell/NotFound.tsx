import clsx from 'clsx';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '../ui/action/buttonStyles';
import { ErrorState } from '../ui/feedback/ErrorState';
import type { RouteHandle } from '../platform/registry';

export function NotFound() {
  const { t } = useTranslation('shell');
  return (
    <ErrorState
      as="h1"
      title={t('notFound.title')}
      description={t('notFound.description')}
      actions={
        <Link
          to="/"
          // `enabled:hover` của buttonClasses không khớp <a>, nên thêm hover riêng.
          className={clsx(buttonClasses('secondary', 'md', false), 'hover:bg-surface-muted')}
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
