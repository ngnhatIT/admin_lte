import clsx from 'clsx';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '../ui/action/buttonStyles';
import { ErrorState } from '../ui/feedback/ErrorState';

/** PC-10: vào thẳng route thiếu quyền. Không tải gì, không tiết lộ nội dung. */
export function Forbidden() {
  const { t } = useTranslation('shell');
  return (
    <ErrorState
      variant="forbidden"
      as="h1"
      title={t('forbidden.title')}
      description={t('forbidden.description')}
      actions={
        <Link
          to="/"
          // `enabled:hover` của buttonClasses không khớp <a>, nên thêm hover riêng.
          className={clsx(buttonClasses('secondary', 'md', false), 'hover:bg-surface-muted')}
        >
          {t('forbidden.back')}
        </Link>
      }
    />
  );
}
