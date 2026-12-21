import { forwardRef, type ReactNode } from 'react';
import clsx from 'clsx';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { Field, type FieldOwnProps } from './Field';
import { controlHeight, fieldControlClasses, type ControlSize } from './controlStyles';

export interface SelectOption {
  /** Radix không cho phép chuỗi rỗng. */
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends FieldOwnProps {
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  name?: string;
  id?: string;
  controlSize?: ControlSize;
  /** Nội dung hiển thị trong ô thay cho nhãn của option đang chọn (vd. mã ngắn ở màn hẹp). */
  valueLabel?: ReactNode;
  className?: string;
}

export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
  {
    label,
    helper,
    error,
    required,
    requiredMark,
    requiredBadgeText,
    options,
    value,
    defaultValue,
    onValueChange,
    placeholder,
    disabled,
    name,
    id,
    controlSize = 'md',
    valueLabel,
    className,
  },
  ref,
) {
  return (
    <Field
      id={id}
      label={label}
      helper={helper}
      error={error}
      required={required}
      requiredMark={requiredMark}
      requiredBadgeText={requiredBadgeText}
      className={className}
    >
      {(a11y) => (
        <SelectPrimitive.Root
          value={value}
          defaultValue={defaultValue}
          onValueChange={onValueChange}
          disabled={disabled}
          name={name}
        >
          <SelectPrimitive.Trigger
            ref={ref}
            {...a11y}
            className={clsx(
              fieldControlClasses(Boolean(error)),
              controlHeight[controlSize],
              'flex items-center justify-between gap-2 text-left data-[placeholder]:text-placeholder disabled:data-[placeholder]:text-disabled-fg',
            )}
          >
            {/* UX-07: giá trị dài cắt bằng dấu ba chấm, không tràn khỏi ô. */}
            <span className="min-w-0 truncate">
              <SelectPrimitive.Value placeholder={placeholder}>{valueLabel}</SelectPrimitive.Value>
            </span>
            <SelectPrimitive.Icon asChild>
              <ChevronDown aria-hidden className="size-4 shrink-0" />
            </SelectPrimitive.Icon>
          </SelectPrimitive.Trigger>
          <SelectPrimitive.Portal>
            <SelectPrimitive.Content
              position="popper"
              sideOffset={4}
              className="bg-surface text-text border-border z-50 max-h-72 w-(--radix-select-trigger-width) min-w-32 overflow-hidden rounded-lg border shadow-md"
            >
              <SelectPrimitive.Viewport className="p-1">
                {options.map((o) => (
                  <SelectPrimitive.Item
                    key={o.value}
                    value={o.value}
                    disabled={o.disabled}
                    className="data-[highlighted]:bg-surface-muted data-[disabled]:text-disabled-fg relative flex min-h-8 cursor-default items-center rounded-md py-1.5 pr-8 pl-3 text-sm outline-none select-none data-[disabled]:cursor-not-allowed"
                  >
                    <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                    <SelectPrimitive.ItemIndicator className="absolute right-2">
                      <Check aria-hidden className="size-4" />
                    </SelectPrimitive.ItemIndicator>
                  </SelectPrimitive.Item>
                ))}
              </SelectPrimitive.Viewport>
            </SelectPrimitive.Content>
          </SelectPrimitive.Portal>
        </SelectPrimitive.Root>
      )}
    </Field>
  );
});
