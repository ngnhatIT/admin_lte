import { Check, Copy } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Alert } from './Alert';

export interface OutcomeBannerProps {
  message: string;
  /** Correlation ID. */
  reference: string;
  /** Kiểm tra lại / Mở bản ghi... do nơi dùng truyền. Không có "Gửi lại" mặc định (UX-05d). */
  actions?: ReactNode;
  title?: string;
  referenceLabel?: string;
  copyLabel?: string;
  copiedLabel?: string;
}

/** UX-05: banner persistent, không phải toast. */
export function OutcomeBanner({
  message,
  reference,
  actions,
  title = 'Chưa xác định được kết quả',
  referenceLabel = 'Mã tham chiếu',
  copyLabel = 'Sao chép mã',
  copiedLabel = 'Đã sao chép',
}: OutcomeBannerProps) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard.writeText(reference).then(() => setCopied(true));
  };
  const Icon = copied ? Check : Copy;
  return (
    <Alert
      tone="warning"
      title={title}
      actions={
        <>
          {actions}
          <button
            type="button"
            onClick={copy}
            className="border-control-border bg-surface text-text inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-surface-muted"
          >
            <Icon aria-hidden="true" className="size-4" />
            <span aria-live="polite">{copied ? copiedLabel : copyLabel}</span>
          </button>
        </>
      }
    >
      <p>{message}</p>
      <p className="mt-1">
        {referenceLabel}: <code className="font-mono">{reference}</code>
      </p>
    </Alert>
  );
}
