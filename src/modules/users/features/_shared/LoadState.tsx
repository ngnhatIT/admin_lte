import { LoadState as Base, type LoadStateProps } from '@/foundation/templates/LoadState';

/** LoadState dùng khóa i18n `load.*` của module users. */
export const LoadState = (p: Omit<LoadStateProps, 'ns'>) => <Base ns="users" {...p} />;
