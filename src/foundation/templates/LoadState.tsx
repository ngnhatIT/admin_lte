import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { isApiError } from '../platform/api';
import { Button } from '../ui/action/Button';
import { Skeleton } from '../ui/display/Skeleton';
import { useDelayedVisible } from '../ui/display/useDelayedVisible';
import { ErrorState } from '../ui/feedback/ErrorState';

/** Loading (skeleton sau 300ms), not found, forbidden, error có mã tham chiếu cho màn một bản ghi. */
export interface LoadStateProps {
  /** Namespace i18n có nhóm khóa `load.*` (loading, notFound, notFoundHint, forbidden, error, errorHint, retry, reference). */
  ns: string;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  children: ReactNode;
}

export function LoadState({ ns, loading, error, onRetry, children }: LoadStateProps) {
  const { t } = useTranslation(ns);
  const showSkeleton = useDelayedVisible(loading);
  if (loading) {
    return showSkeleton ? (
      <div aria-busy="true" role="status" className="flex flex-col gap-3">
        <span className="sr-only">{t('load.loading')}</span>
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
