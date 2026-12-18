import clsx from 'clsx';

/** Chiều cao control: sm 28 · md 32 · lg 36 · xl 44. */
export type ControlSize = 'sm' | 'md' | 'lg' | 'xl';

export const controlHeight: Record<ControlSize, string> = {
  sm: 'h-7',
  md: 'h-8',
  lg: 'h-9',
  xl: 'h-11',
};

/** Style dùng chung cho input/textarea/select trigger. Read-only khác disabled (DS-08). */
export function fieldControlClasses(invalid: boolean) {
  return clsx(
    'text-text bg-surface placeholder:text-placeholder w-full rounded-md border px-3 text-sm',
    invalid ? 'border-status-border-danger' : 'border-control-border',
    'enabled:not-[[readonly]]:hover:border-text-secondary',
    // thuộc tính readonly, không dùng :read-only vì nó khớp cả <button> (Select trigger)
    '[&[readonly]]:bg-surface-muted [&[readonly]]:border-border',
    'disabled:bg-disabled-bg disabled:text-disabled-fg disabled:border-disabled-border disabled:placeholder:text-disabled-fg disabled:cursor-not-allowed',
  );
}
