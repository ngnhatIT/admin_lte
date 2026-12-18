import { forwardRef, type InputHTMLAttributes } from 'react';
import clsx from 'clsx';
import { Field, type FieldOwnProps } from './Field';
import { controlHeight, fieldControlClasses, type ControlSize } from './controlStyles';

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'required'>, FieldOwnProps {
  controlSize?: ControlSize;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    helper,
    error,
    required,
    requiredMark,
    requiredBadgeText,
    controlSize = 'md',
    id,
    className,
    ...rest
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
        <input
          ref={ref}
          {...a11y}
          className={clsx(fieldControlClasses(Boolean(error)), controlHeight[controlSize])}
          {...rest}
        />
      )}
    </Field>
  );
});
