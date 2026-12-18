import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react';

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';
export type StatusTone = Exclude<Tone, 'neutral'>;

export const toneIcon: Record<StatusTone, LucideIcon> = {
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
  info: Info,
};

export const toneBadge: Record<Tone, string> = {
  neutral: 'bg-surface-muted text-text',
  success: 'bg-success-bg text-success-fg',
  warning: 'bg-warning-bg text-warning-fg',
  danger: 'bg-danger-bg text-danger-fg',
  info: 'bg-info-bg text-info-fg',
};

// Viền + vạch trái 4px (DS-13): nền status nhạt nên bắt buộc có viền.
export const toneBox: Record<StatusTone, string> = {
  success: 'bg-success-bg text-success-fg border-status-border-success',
  warning: 'bg-warning-bg text-warning-fg border-status-border-warning',
  danger: 'bg-danger-bg text-danger-fg border-status-border-danger',
  info: 'bg-info-bg text-info-fg border-status-border-info',
};
