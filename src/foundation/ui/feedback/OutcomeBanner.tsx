import { Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { buttonClasses } from '../action/buttonStyles';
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
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = () => {
    navigator.clipboard
      .writeText(reference)
      .then(() => {
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 2000);
      })
      // Trình duyệt chặn clipboard: không báo "đã sao chép"; mã vẫn hiển thị (bấm để chọn cả mã) cho người dùng tự chép.
      .catch(() => setCopied(false));
  };
  const Icon = copied ? Check : Copy;
  return (
    <Alert
      tone="warning"
      title={title}
      actions={
        <>
          {actions}
          <button type="button" onClick={copy} className={buttonClasses('secondary', 'sm', false)}>
            <Icon aria-hidden="true" className="size-4" />
            <span aria-live="polite">{copied ? copiedLabel : copyLabel}</span>
          </button>
        </>
      }
    >
      <p>{message}</p>
      <p className="mt-1">
        {referenceLabel}: <code className="font-mono select-all">{reference}</code>
      </p>
    </Alert>
  );
}
