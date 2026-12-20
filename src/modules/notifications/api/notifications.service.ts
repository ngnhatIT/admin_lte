import { api } from '@/foundation/platform/api';
import type { NotificationFilter, NotificationPage } from './types';

export const notificationsService = {
  list: (q: { filter: NotificationFilter; page?: number; size?: number }, signal?: AbortSignal) =>
    api.get<NotificationPage>('/notifications', { query: { ...q }, signal }),
  /** Idempotent: gửi lại không đổi kết quả. */
  markRead: (body: { ids: string[] } | { all: true }) =>
    api.post<void>('/notifications/read', body),
};
