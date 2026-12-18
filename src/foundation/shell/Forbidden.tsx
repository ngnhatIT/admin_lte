import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '../ui/feedback/ErrorState';

/** PC-10: vào thẳng route thiếu quyền. Không tải gì, không tiết lộ nội dung. */
export function Forbidden() {
  const { t } = useTranslation('shell');
  return (
    <ErrorState
      variant="forbidden"
      title={t('forbidden.title')}
      description={t('forbidden.description')}
      actions={
        <Link
          to="/"
          className="border-control-border bg-surface text-text hover:bg-surface-muted inline-flex min-h-10 items-center rounded-lg border px-4 text-sm font-medium"
        >
          {t('forbidden.back')}
        </Link>
      }
    />
  );
}
