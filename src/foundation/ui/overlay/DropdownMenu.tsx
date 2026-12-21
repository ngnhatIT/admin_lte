import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react';
import * as RDM from '@radix-ui/react-dropdown-menu';
import clsx from 'clsx';

const Content = forwardRef<
  ElementRef<typeof RDM.Content>,
  ComponentPropsWithoutRef<typeof RDM.Content>
>(function Content({ className, sideOffset = 4, ...props }, ref) {
  return (
    <RDM.Portal>
      <RDM.Content
        ref={ref}
        sideOffset={sideOffset}
        className={clsx(
          'border-border bg-surface text-text z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-48 overflow-y-auto rounded-lg border p-1 shadow-lg',
          className,
        )}
        {...props}
      />
    </RDM.Portal>
  );
});

const itemCls =
  'flex min-h-9 cursor-default items-center gap-2 rounded-md px-2 text-sm outline-none select-none data-[disabled]:text-disabled-fg data-[highlighted]:bg-surface-muted';

const Item = forwardRef<ElementRef<typeof RDM.Item>, ComponentPropsWithoutRef<typeof RDM.Item>>(
  function Item({ className, ...props }, ref) {
    return <RDM.Item ref={ref} className={clsx(itemCls, className)} {...props} />;
  },
);

const Label = forwardRef<ElementRef<typeof RDM.Label>, ComponentPropsWithoutRef<typeof RDM.Label>>(
  function Label({ className, ...props }, ref) {
    return (
      <RDM.Label
        ref={ref}
        className={clsx('text-text-secondary px-2 py-1.5 text-xs font-medium', className)}
        {...props}
      />
    );
  },
);

const Separator = forwardRef<
  ElementRef<typeof RDM.Separator>,
  ComponentPropsWithoutRef<typeof RDM.Separator>
>(function Separator({ className, ...props }, ref) {
  return <RDM.Separator ref={ref} className={clsx('bg-border my-1 h-px', className)} {...props} />;
});

/** Radix DropdownMenu với style của EAF (menu người dùng, flyout sidebar). */
export const DropdownMenu = {
  Root: RDM.Root,
  Trigger: RDM.Trigger,
  Content,
  Item,
  Label,
  Separator,
};
