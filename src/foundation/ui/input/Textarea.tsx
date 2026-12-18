import { forwardRef, type TextareaHTMLAttributes } from 'react';
import clsx from 'clsx';
import { Field, type FieldOwnProps } from './Field';
import { fieldControlClasses } from './controlStyles';

export interface TextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'required'>, FieldOwnProps {}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    label,
    helper,
    error,
    required,
    requiredMark,
    requiredBadgeText,
    id,
    className,
    rows = 4,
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
        <textarea
          ref={ref}
          rows={rows}
          {...a11y}
          className={clsx(fieldControlClasses(Boolean(error)), 'min-h-16 resize-y py-1.5')}
          {...rest}
        />
      )}
    </Field>
  );
});
