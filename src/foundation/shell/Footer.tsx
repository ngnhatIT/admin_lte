import { useTranslation } from 'react-i18next';

/** Chân trang một dòng: tên sản phẩm và phiên bản. */
export function Footer({ version }: { version: string }) {
  const { t } = useTranslation('shell');
  return (
    <footer className="border-border bg-surface text-text-secondary flex h-10 shrink-0 items-center gap-2 border-t px-4 text-xs md:px-6">
      <span>© EAF</span>
      <span aria-hidden>·</span>
      <span title={t('footer', { version })}>v{version}</span>
    </footer>
  );
}
