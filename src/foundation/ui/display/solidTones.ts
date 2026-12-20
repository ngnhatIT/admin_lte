export type StatBoxTone = 'primary' | 'info' | 'success' | 'warning' | 'danger' | 'accent';

export const SOLID_TONES: readonly StatBoxTone[] = [
  'primary',
  'info',
  'success',
  'warning',
  'danger',
  'accent',
];

// Chuỗi class đầy đủ để Tailwind quét được.
export const solidCls: Record<StatBoxTone, string> = {
  primary: 'bg-solid-primary text-on-solid-primary',
  info: 'bg-solid-info text-on-solid-info',
  success: 'bg-solid-success text-on-solid-success',
  warning: 'bg-solid-warning text-on-solid-warning',
  danger: 'bg-solid-danger text-on-solid-danger',
  accent: 'bg-solid-accent text-on-solid-accent',
};
