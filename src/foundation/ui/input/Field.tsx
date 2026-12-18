import { useId, type ReactNode } from 'react';
import clsx from 'clsx';
import { CircleAlert } from 'lucide-react';

/** UX-10: 'asterisk' cho vi/en, 'badge' (必須) cho ja. */
export type RequiredMark = 'asterisk' | 'badge';

export interface FieldOwnProps {
  label: ReactNode;
  helper?: ReactNode;
  /** UX-11: hiển thị dưới field, icon + text danger-fg. */
  error?: ReactNode;
  required?: boolean;
  requiredMark?: RequiredMark;
  requiredBadgeText?: string;
}

export interface ControlA11yProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
  'aria-required'?: true;
}

export function describedByIds(id: string, helper: ReactNode, error: ReactNode) {
  return (
    [helper ? `${id}-helper` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') ||
    undefined
  );
}

export function controlA11y(
  id: string,
  p: Pick<FieldOwnProps, 'helper' | 'error' | 'required'>,
): ControlA11yProps {
  return {
    id,
    'aria-describedby': describedByIds(id, p.helper, p.error),
    'aria-invalid': p.error ? true : undefined,
    'aria-required': p.required ? true : undefined,
  };
}

export function RequiredIndicator({
  mark = 'asterisk',
  badgeText = '必須',
}: {
  mark?: RequiredMark;
  badgeText?: string;
}) {
  return mark === 'badge' ? (
    <span className="bg-danger-bg text-danger-fg ml-1.5 rounded-sm px-1 text-xs font-medium">
      {badgeText}
    </span>
  ) : (
    <span aria-hidden className="text-danger-fg ml-0.5">
      *
    </span>
  );
}

export function FieldMessages({
  id,
  helper,
  error,
}: {
  id: string;
  helper?: ReactNode;
  error?: ReactNode;
}) {
  return (
    <>
      {helper ? (
        <p id={`${id}-helper`} className="text-text-secondary text-xs">
          {helper}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-danger-fg flex items-start gap-1 text-xs">
          <CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </>
  );
}

export interface FieldProps extends FieldOwnProps {
  id?: string;
  className?: string;
  children: (a11y: ControlA11yProps) => ReactNode;
}

/** Label trên field + helper/error liên kết aria-describedby (DS-08, UX-10, UX-11). */
export function Field({
  id: idProp,
  label,
  helper,
  error,
  required,
  requiredMark,
  requiredBadgeText,
  className,
  children,
}: FieldProps) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-text text-sm font-medium">
        {label}
        {required ? <RequiredIndicator mark={requiredMark} badgeText={requiredBadgeText} /> : null}
      </label>
      {children(controlA11y(id, { helper, error, required }))}
      <FieldMessages id={id} helper={helper} error={error} />
    </div>
  );
}
