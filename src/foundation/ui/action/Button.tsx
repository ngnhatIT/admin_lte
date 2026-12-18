import { forwardRef, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import { LoaderCircle } from 'lucide-react';
import { buttonClasses, type ButtonSize, type ButtonVariant } from './buttonStyles';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** DS-07/UX-08: giữ nguyên kích thước, chặn click và submit ngay. */
  loading?: boolean;
  /** Nhãn đọc cho screen reader khi loading. */
  loadingLabel?: string;
  leadingIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'secondary',
    size = 'md',
    loading = false,
    loadingLabel = 'Đang tải',
    leadingIcon,
    type = 'button',
    className,
    children,
    onClick,
    ...rest
  },
  ref,
) {
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (loading) {
      e.preventDefault(); // chặn submit form
      return;
    }
    onClick?.(e);
  };
  return (
    <button
      ref={ref}
      type={type}
      aria-busy={loading || undefined}
      onClick={handleClick}
      className={clsx(buttonClasses(variant, size, false), className)}
      {...rest}
    >
      {/* opacity-0 (không invisible) để nhãn vẫn nằm trong accessible name và giữ nguyên bề rộng */}
      <span
        className={
          loading ? 'inline-flex items-center gap-2 opacity-0' : 'inline-flex items-center gap-2'
        }
      >
        {leadingIcon}
        {children}
      </span>
      {loading ? (
        <span className="absolute inset-0 inline-flex items-center justify-center">
          <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />
          <span className="sr-only">{loadingLabel}</span>
        </span>
      ) : null}
    </button>
  );
});
