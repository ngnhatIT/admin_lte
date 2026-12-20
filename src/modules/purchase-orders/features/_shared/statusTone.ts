import type { Tone } from '@/foundation/ui/display/tones';
import type { PurchaseOrderStatus } from '../../api/types';

export const STATUS_TONE: Record<PurchaseOrderStatus, Tone> = {
  draft: 'neutral',
  submitted: 'info',
  approved: 'success',
  rejected: 'danger',
  cancelled: 'warning',
};
