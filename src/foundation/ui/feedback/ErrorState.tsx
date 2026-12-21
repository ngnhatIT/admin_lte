import { CircleAlert, Lock } from 'lucide-react';
import type { ReactNode } from 'react';

export interface ErrorStateProps {
  variant?: 'error' | 'forbidden';
  /** UX-12: điều gì xảy ra. */
  title: string;
  /** UX-12: cách khắc phục. Không đưa mã kỹ thuật thô. */
  description?: string;
  /** Correlation ID cho lỗi hệ thống. */
  reference?: string;
  referenceLabel?: string;
  actions?: ReactNode;
  /** 'h1' khi ErrorState là nội dung chính của trang (404, 403, lỗi route) để trang có tiêu đề. */
  as?: 'h1' | 'p';
}

export function ErrorState({
  variant = 'error',
  title,
  description,
  reference,
  referenceLabel = 'Mã tham chiếu',
  actions,
  as: Title = 'p',
}: ErrorStateProps) {
  const Icon = variant === 'forbidden' ? Lock : CircleAlert;
  return (
    <div
      role={variant === 'error' ? 'alert' : undefined}
      data-variant={variant}
      className="flex flex-col items-center gap-2 px-4 py-12 text-center"
    >
      <Icon aria-hidden="true" className="text-text-secondary size-6" />
      <Title className="text-text text-base font-medium">{title}</Title>
      {description && <p className="text-text-secondary text-sm">{description}</p>}
      {reference && (
        <p className="text-text-secondary text-sm">
          {referenceLabel}: <code className="font-mono">{reference}</code>
        </p>
      )}
      {actions && <div className="mt-2 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}
