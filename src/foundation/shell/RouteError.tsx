import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouteError } from 'react-router';
import { Button } from '../ui/action/Button';
import { ErrorState } from '../ui/feedback/ErrorState';
import { StatusPage } from '../templates/StatusPage';

/** P0-6, REL-02, OBS-01: lỗi tải chunk/render của route. `fullPage` cho route gốc (ngoài shell). */
export function RouteError({ fullPage = false }: { fullPage?: boolean }) {
  const { t } = useTranslation('shell');
  const error = useRouteError();
  const [reference] = useState(() => crypto.randomUUID());
  useEffect(() => {
    // Log kèm mã tham chiếu; không đưa stack ra giao diện.
    console.error(`[${reference}]`, error);
  }, [reference, error]);
  const reload = <Button onClick={() => window.location.reload()}>{t('routeError.reload')}</Button>;
  if (fullPage)
    return (
      <StatusPage
        code="500"
        tone="danger"
        title={t('routeError.title')}
        description={t('routeError.description')}
        reference={reference}
        referenceLabel={t('tabError.reference')}
        actions={reload}
      />
    );
  return (
    <ErrorState
      as="h1"
      title={t('routeError.title')}
      description={t('routeError.description')}
      reference={reference}
      referenceLabel={t('tabError.reference')}
      actions={reload}
    />
  );
}
