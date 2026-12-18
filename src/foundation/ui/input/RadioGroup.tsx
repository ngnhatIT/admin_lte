import { forwardRef, useId, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import * as RadioPrimitive from '@radix-ui/react-radio-group';
import { describedByIds, FieldMessages, RequiredIndicator, type RequiredMark } from './Field';

export interface RadioOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps extends Omit<
  ComponentPropsWithoutRef<typeof RadioPrimitive.Root>,
  'children' | 'required'
> {
  label: ReactNode;
  options: RadioOption[];
  helper?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  requiredMark?: RequiredMark;
  requiredBadgeText?: string;
}

export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(function RadioGroup(
  {
    label,
    options,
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
    <div className={['flex flex-col gap-1.5', className].filter(Boolean).join(' ')}>
      <span id={`${id}-label`} className="text-text text-sm font-medium">
        {label}
        {required ? <RequiredIndicator mark={requiredMark} badgeText={requiredBadgeText} /> : null}
      </span>
      <RadioPrimitive.Root
        ref={ref}
        id={id}
        aria-labelledby={`${id}-label`}
        aria-describedby={describedByIds(id, helper, error)}
        aria-invalid={error ? true : undefined}
        aria-required={required ? true : undefined}
        className="flex flex-col gap-2"
        {...rest}
      >
        {options.map((o) => (
          <div key={o.value} className="flex items-center gap-2">
            <RadioPrimitive.Item
              id={`${id}-${o.value}`}
              value={o.value}
              disabled={o.disabled}
              className={[
                'bg-surface flex size-5 shrink-0 items-center justify-center rounded-full border',
                error ? 'border-status-border-danger' : 'border-control-border',
                'enabled:hover:border-text-secondary data-[state=checked]:border-primary',
                'disabled:bg-disabled-bg disabled:border-disabled-border disabled:cursor-not-allowed',
              ].join(' ')}
            >
              <RadioPrimitive.Indicator className="bg-primary size-2.5 rounded-full [button:disabled_&]:bg-disabled-fg" />
            </RadioPrimitive.Item>
            <label htmlFor={`${id}-${o.value}`} className="text-text text-sm">
              {o.label}
            </label>
          </div>
        ))}
      </RadioPrimitive.Root>
      <FieldMessages id={id} helper={helper} error={error} />
    </div>
  );
});
