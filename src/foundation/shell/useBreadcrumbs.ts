import { useEffect } from 'react';
import { useMatches } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { RouteHandle } from '../platform/registry';

export interface Crumb {
  label: string;
  to?: string;
}

/** Nguồn: `handle.breadcrumb` của các route khớp URL (do registry sinh). Cần data router. */
export function useBreadcrumbs(): Crumb[] {
  const { t } = useTranslation('shell');
  return useMatches().flatMap((m) => {
    const b = (m.handle as Partial<RouteHandle> | undefined)?.breadcrumb;
    return b ? [{ label: t(b.key, { ns: b.namespace }), to: m.pathname }] : [];
  });
}

/** `${titlePrefix}${tên trang} – EAF`, cập nhật khi đổi route hoặc ngôn ngữ. */
export function useDocumentTitle(titlePrefix = ''): void {
  const { t } = useTranslation('shell');
  const name = useBreadcrumbs().at(-1)?.label;
  const suffix = t('pageSuffix');
  useEffect(() => {
    document.title = `${titlePrefix}${name ? `${name} – ` : ''}${suffix}`;
  }, [titlePrefix, name, suffix]);
}
