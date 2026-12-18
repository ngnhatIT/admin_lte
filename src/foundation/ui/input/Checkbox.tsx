import { forwardRef, useId, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { Check, Minus } from 'lucide-react';
import { controlA11y, FieldMessages, RequiredIndicator, type RequiredMark } from './Field';

export interface CheckboxProps extends Omit<
  ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>,
  'children' | 'required'
> {
  label: ReactNode;
  helper?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  requiredMark?: RequiredMark;
  requiredBadgeText?: string;
}

export const Checkbox = forwardRef<HTMLButtonElement, CheckboxProps>(function Checkbox(
  {
    label,
    helper,
    error,
    required,
    requiredMark,
    requiredBadgeText,
    id: idProp,
    className,
    ...rest
  },
  ref,
) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <div className={['flex flex-col gap-1', className].filter(Boolean).join(' ')}>
      <div className="flex items-start gap-2">
        <CheckboxPrimitive.Root
          ref={ref}
          {...controlA11y(id, { helper, error, required })}
          className={[
            'bg-surface mt-px flex size-5 shrink-0 items-center justify-center rounded-sm border',
            error ? 'border-status-border-danger' : 'border-control-border',
            'enabled:hover:border-text-secondary',
            'data-[state=checked]:bg-primary data-[state=checked]:border-primary data-[state=checked]:text-on-primary',
            'data-[state=indeterminate]:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:text-on-primary',
            'disabled:bg-disabled-bg disabled:border-disabled-border disabled:text-disabled-fg disabled:cursor-not-allowed',
          ].join(' ')}
          {...rest}
        >
          <CheckboxPrimitive.Indicator>
            <Check
              aria-hidden
              className="size-3.5 in-data-[state=indeterminate]:hidden"
              strokeWidth={3}
            />
            <Minus
              aria-hidden
              className="size-3.5 in-data-[state=checked]:hidden"
              strokeWidth={3}
            />
          </CheckboxPrimitive.Indicator>
        </CheckboxPrimitive.Root>
        <label htmlFor={id} className="text-text text-sm">
          {label}
          {required ? (
            <RequiredIndicator mark={requiredMark} badgeText={requiredBadgeText} />
          ) : null}
        </label>
      </div>
      <FieldMessages id={id} helper={helper} error={error} />
    </div>
  );
});
