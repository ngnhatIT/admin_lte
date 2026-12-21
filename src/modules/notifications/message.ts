import type { TFunction } from 'i18next';
import type { AppNotification } from './api';

/** Nội dung một thông báo theo ngôn ngữ hiện tại. */
export const messageOf = (t: TFunction, n: AppNotification) =>
  t(`kind.${n.kind}`, {
    actor: n.actor,
    resource: t(`resource.${n.resourceType}`, { defaultValue: n.resourceType }),
    ref: n.resourceRef ?? '',
  });

/** Nơi xem chi tiết; ref là mã nghiệp vụ nên mở danh sách đã lọc theo mã. */
export function targetOf(n: AppNotification): string {
  const ref = encodeURIComponent(n.resourceRef ?? '');
  switch (n.kind) {
    case 'own-role-changed':
      return '/account';
    case 'created':
      if (n.resourceType === 'users') return `/users?q=${ref}`;
      return n.resourceId ? `/roles/${encodeURIComponent(n.resourceId)}` : '/roles';
    default:
      return n.resourceRef ? `/audit?q=${ref}` : '/audit';
  }
}
