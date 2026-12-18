import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { isApiError } from '@/foundation/platform/api';
import { Button } from '@/foundation/ui/action/Button';
import { Skeleton } from '@/foundation/ui/display/Skeleton';
import { useDelayedVisible } from '@/foundation/ui/display/useDelayedVisible';
import { ErrorState } from '@/foundation/ui/feedback/ErrorState';

/** Loading (skeleton sau 300ms), not found, forbidden, error có mã tham chiếu cho màn một bản ghi. */
export function LoadState({
  loading,
  error,
  onRetry,
  children,
}: {
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation('users');
  const showSkeleton = useDelayedVisible(loading);
  if (loading) {
    return showSkeleton ? (
      <div aria-busy="true" className="flex flex-col gap-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    ) : (
      <p role="status" className="sr-only">
        {t('load.loading')}
      </p>
    );
  }
  if (error) {
    const api = isApiError(error) ? error : null;
    if (api?.category === 'not-found') {
      return <ErrorState title={t('load.notFound')} description={t('load.notFoundHint')} />;
    }
    if (api?.category === 'forbidden') {
      return <ErrorState variant="forbidden" title={t('load.forbidden')} />;
    }
    return (
      <ErrorState
        title={t('load.error')}
        description={t('load.errorHint')}
        reference={api?.correlationId}
        referenceLabel={t('load.reference')}
        actions={<Button onClick={onRetry}>{t('load.retry')}</Button>}
      />
    );
  }
  return <>{children}</>;
}
