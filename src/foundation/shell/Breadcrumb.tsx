import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Tooltip } from '../ui/overlay/Tooltip';
import type { Crumb } from './useBreadcrumbs';

export interface BreadcrumbProps {
  items: Crumb[];
}

/** Một dòng, cắt "…" kèm tooltip đầy đủ (UX-07). Mục cuối là trang hiện tại. */
export function Breadcrumb({ items }: BreadcrumbProps) {
  const { t } = useTranslation('shell');
  // Một mục = chính trang hiện tại, đã có ở tiêu đề trang (R-01).
  if (items.length <= 1) return null;
  return (
    <nav aria-label={t('header.breadcrumb')} className="min-w-0 max-w-full">
      <ol className="flex items-center gap-2 text-sm">
        {items.map((c, i) => {
          const last = i === items.length - 1;
          const text = (
            <span
              data-truncate
              className={last ? 'text-text block truncate font-medium' : 'block truncate'}
            >
              {c.label}
            </span>
          );
          return (
            <li key={`${i}-${c.label}`} className="flex min-w-0 items-center gap-2">
              {i > 0 && (
                <span aria-hidden className="text-text-secondary">
                  /
                </span>
              )}
              <Tooltip content={c.label} truncatedOnly side="bottom">
                {last ? (
                  <span aria-current="page" className="min-w-0">
                    {text}
                  </span>
                ) : (
                  <Link to={c.to ?? '/'} className="text-text-secondary hover:text-text min-w-0">
                    {text}
                  </Link>
                )}
              </Tooltip>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
