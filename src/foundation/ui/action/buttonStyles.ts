import clsx from 'clsx';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';
/** Chiều cao control: sm 28 · md 32 · lg 36 · xl 44 (spec §3.2). */
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';

const variants: Record<ButtonVariant, string> = {
  // UX-16: dark mode hover đổi nền và có viền 1px primary-hover-ring (transparent ở light)
  primary:
    'bg-primary text-on-primary border-primary enabled:hover:bg-primary-hover enabled:hover:border-primary-hover-ring enabled:active:bg-primary-hover enabled:active:translate-y-px',
  secondary:
    'bg-surface text-text border-control-border enabled:hover:bg-surface-muted enabled:active:bg-border enabled:active:translate-y-px',
  danger:
    'bg-danger-solid text-on-primary border-danger-solid enabled:hover:bg-danger-solid-hover enabled:hover:border-danger-solid-hover enabled:active:bg-danger-solid-hover enabled:active:translate-y-px',
};

export const buttonSizeBox: Record<ButtonSize, string> = {
  sm: 'h-7 min-w-7',
  md: 'h-8 min-w-8',
  lg: 'h-9 min-w-9',
  xl: 'h-11 min-w-11',
};

const sizePadding: Record<ButtonSize, string> = {
  sm: 'px-2.5',
  md: 'px-3',
  lg: 'px-4',
  xl: 'px-5',
};

export function buttonClasses(variant: ButtonVariant, size: ButtonSize, iconOnly: boolean) {
  return clsx(
    'relative inline-flex shrink-0 items-center justify-center gap-2 rounded-md border text-sm font-medium whitespace-nowrap select-none',
    'disabled:cursor-not-allowed disabled:border-disabled-border disabled:bg-disabled-bg disabled:text-disabled-fg',
    buttonSizeBox[size],
    iconOnly ? 'p-0' : sizePadding[size],
    variants[variant],
  );
}
