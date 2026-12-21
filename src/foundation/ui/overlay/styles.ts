import { buttonClasses } from '../action/buttonStyles';

// UX-16: nút trong overlay dùng chung style với Button (chiều cao, radius, hover, viền hover dark).
export const btnPrimary = buttonClasses('primary', 'md', false);
export const btnDanger = buttonClasses('danger', 'md', false);
export const btnSecondary = buttonClasses('secondary', 'md', false);
export const overlayCls = 'fixed inset-0 z-50 bg-scrim';
export const closeBtnCls =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-muted';
