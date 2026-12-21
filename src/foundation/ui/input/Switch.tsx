import { forwardRef, useId, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { FieldMessages } from './Field';

export interface SwitchProps extends Omit<
  ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>,
  'children'
> {
  label: ReactNode;
  helper?: ReactNode;
}

export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  { label, helper, id: idProp, className, ...rest },
  ref,
) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <div className={['flex flex-col gap-1', className].filter(Boolean).join(' ')}>
      <div className="flex items-center gap-2">
        <SwitchPrimitive.Root
          ref={ref}
          id={id}
          aria-describedby={helper ? `${id}-helper` : undefined}
          className="bg-control-border data-[state=checked]:bg-primary enabled:data-[state=unchecked]:hover:bg-text-secondary enabled:data-[state=checked]:hover:bg-primary-hover disabled:bg-disabled-bg disabled:border-disabled-border inline-flex h-6 w-10 shrink-0 items-center rounded-full border border-transparent p-0.5 disabled:cursor-not-allowed"
          {...rest}
        >
          <SwitchPrimitive.Thumb className="bg-surface data-[state=checked]:bg-on-primary block size-[18px] rounded-full data-[state=checked]:translate-x-4 [button:disabled_&]:bg-disabled-fg" />
        </SwitchPrimitive.Root>
        <label htmlFor={id} className="text-text text-sm">
          {label}
        </label>
      </div>
      <FieldMessages id={id} helper={helper} />
    </div>
  );
});
