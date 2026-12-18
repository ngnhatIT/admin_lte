import clsx from 'clsx';
import { LoaderCircle } from 'lucide-react';

export interface SpinnerProps {
  label?: string;
  className?: string;
}

export function Spinner({ label = 'Đang tải', className }: SpinnerProps) {
  return (
    <span role="status" aria-label={label} className="inline-flex items-center">
      <LoaderCircle
        aria-hidden="true"
        className={clsx('text-text-secondary size-5 motion-safe:animate-spin', className)}
      />
    </span>
  );
}
