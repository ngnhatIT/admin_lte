// Khung "login box" kiểu AdminLTE: logo + tên sản phẩm phía trên, nội dung trong card giữa màn.
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cardCls } from '../ui/display/cardStyles';
import { MockBadge } from '../ui/display/MockBadge';

export function AuthLayout({
  showMockBadge,
  children,
}: {
  showMockBadge?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation('auth');
  return (
    <main className="grid min-h-[100dvh] place-items-center p-6">
      <div className="flex w-full max-w-sm flex-col gap-4">
        <p className="text-text flex items-center justify-center gap-2 text-lg font-semibold">
          <span
            aria-hidden
            className="bg-solid-primary text-on-solid-primary grid size-9 place-items-center rounded-md text-base"
          >
            E
          </span>
          {t('brand')}
        </p>
        {showMockBadge && (
          <div className="flex justify-center">
            <MockBadge />
          </div>
        )}
        <div className={`${cardCls} p-7`}>{children}</div>
      </div>
    </main>
  );
}
