// Trang lỗi toàn màn (500, bảo trì) kiểu AdminLTE: mã lớn, tiêu đề, hướng dẫn, thao tác.
import type { ReactNode } from 'react';

export interface StatusPageProps {
  code: string;
  tone: 'danger' | 'warning';
  title: string;
  description: string;
  reference?: string;
  referenceLabel?: string;
  actions?: ReactNode;
}

export function StatusPage({
  code,
  tone,
  title,
  description,
  reference,
  referenceLabel = 'Mã tham chiếu',
  actions,
}: StatusPageProps) {
  return (
    <main className="grid min-h-[100dvh] place-items-center p-6">
      <div role="alert" className="flex max-w-md flex-col items-center gap-3 text-center">
        <p
          aria-hidden
          className={`text-7xl font-semibold tabular-nums ${tone === 'danger' ? 'text-danger-fg' : 'text-warning-fg'}`}
        >
          {code}
        </p>
        <h1 className="text-text text-2xl font-semibold">{title}</h1>
        <p className="text-text-secondary text-sm">{description}</p>
        {reference && (
          <p className="text-text-secondary text-sm">
            {referenceLabel}: <code className="font-mono">{reference}</code>
          </p>
        )}
        {actions && <div className="mt-2 flex flex-wrap justify-center gap-2">{actions}</div>}
      </div>
    </main>
  );
}
