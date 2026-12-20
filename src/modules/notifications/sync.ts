// Đồng bộ đã đọc giữa các cửa sổ: báo "đã đổi", cửa sổ nhận tự tải lại từ server (không gửi dữ liệu).
// Trình duyệt không có BroadcastChannel thì dựa vào polling 30s.
import { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationsService } from './api';

export const NOTIFICATIONS_KEY = ['notifications'] as const;
let channel: BroadcastChannel | null | undefined;
const chan = () =>
  channel === undefined
    ? (channel =
        typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('eaf.notifications'))
    : channel;

export const announceChanged = () => chan()?.postMessage('changed');

export function useNotificationsSync() {
  const qc = useQueryClient();
  useEffect(() => {
    const c = chan();
    if (!c) return;
    const h = () => void qc.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    c.addEventListener('message', h);
    return () => c.removeEventListener('message', h);
  }, [qc]);
}

/** Đánh dấu đã đọc rồi làm mới mọi danh sách thông báo ở cửa sổ này và các cửa sổ khác. Không tự retry. */
export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { ids: string[] } | { all: true }) => notificationsService.markRead(body),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
      announceChanged();
    },
  });
}
