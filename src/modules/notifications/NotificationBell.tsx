import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useFormat } from '@/foundation/platform/i18n';
import { DropdownMenu } from '@/foundation/ui/overlay/DropdownMenu';
import { notificationsService } from './api';
import { messageOf, targetOf } from './message';
import { NOTIFICATIONS_KEY, useMarkRead, useNotificationsSync } from './sync';

// A11y: trạng thái là chữ đọc được (không phải item disabled, tương phản thấp, không đọc được).
const noteCls = 'text-text-secondary px-2 py-2 text-sm';

/** Chuông ở header: 10 thông báo mới nhất, polling 30s, đánh dấu đã đọc (design §5.5). */
export function NotificationBell() {
  const { t } = useTranslation('notifications');
  const fmt = useFormat();
  useNotificationsSync();
  const markRead = useMarkRead();
  const [open, setOpen] = useState(false);
  const q = useQuery({
    queryKey: [...NOTIFICATIONS_KEY, 'bell'],
    queryFn: ({ signal }) => notificationsService.list({ filter: 'all', size: 10 }, signal),
    refetchInterval: 30_000,
  });
  const unread = q.data?.unreadCount ?? 0;

  return (
    // modal={false}: menu modal gắn aria-hidden lên phần còn lại của trang trong khi ô lọc menu, link vẫn focus được (axe aria-hidden-focus).
    <DropdownMenu.Root modal={false} open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger
        aria-label={unread ? t('bell.labelUnread', { count: unread }) : t('bell.label')}
        className="text-text hover:bg-surface-muted relative grid size-10 shrink-0 place-items-center rounded-md"
      >
        <Bell aria-hidden className="size-5" />
        {unread > 0 && (
          // Số vẽ bằng pseudo-element: axe (label-content-name-mismatch) coi chữ trong nút là nhãn nhìn thấy,
          // còn tên truy cập đầy đủ đã nằm ở aria-label.
          <span
            aria-hidden
            data-count={unread > 99 ? '99+' : unread}
            className="bg-solid-danger text-on-solid-danger absolute top-1 right-0.5 min-w-4 rounded-full px-1 text-center text-[10px] leading-4 font-semibold tabular-nums after:content-[attr(data-count)]"
          />
        )}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" className="w-80 max-w-[calc(100vw-1rem)]">
        <DropdownMenu.Label>
          {unread ? t('bell.titleUnread', { count: unread }) : t('bell.title')}
        </DropdownMenu.Label>
        {q.isPending ? (
          <p className={noteCls}>{t('load.loading')}</p>
        ) : q.isError ? (
          <p role="alert" className={noteCls}>
            {t('bell.error')}
          </p>
        ) : q.data.rows.length === 0 ? (
          <p className={noteCls}>{t('empty.title')}</p>
        ) : (
          q.data.rows.map((n) => (
            <DropdownMenu.Item
              key={n.id}
              asChild
              className="h-auto items-start py-2"
              onSelect={() => {
                if (!n.read) markRead.mutate({ ids: [n.id] });
              }}
            >
              <Link to={targetOf(n)}>
                <span
                  aria-hidden
                  className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? '' : 'bg-solid-primary'}`}
                />
                <span className="flex min-w-0 flex-col">
                  <span className={`break-words ${n.read ? '' : 'font-semibold'}`}>
                    {!n.read && <span className="sr-only">{t('unread')}: </span>}
                    {messageOf(t, n)}
                  </span>
                  <span className="text-text-secondary text-xs">{fmt.dateTime(n.at)}</span>
                </span>
              </Link>
            </DropdownMenu.Item>
          ))
        )}
        <DropdownMenu.Separator />
        {markRead.isError && (
          <p role="alert" className="text-danger-fg px-2 py-2 text-sm">
            {t('markFailed')}
          </p>
        )}
        <DropdownMenu.Item
          disabled={!unread}
          // Giữ menu mở tới khi xong: lỗi thì người dùng thấy câu báo ở trên, thành công mới đóng.
          onSelect={(e) => {
            e.preventDefault();
            markRead.mutate({ all: true }, { onSuccess: () => setOpen(false) });
          }}
        >
          {t('markAll')}
        </DropdownMenu.Item>
        <DropdownMenu.Item asChild>
          <Link to="/notifications" className="text-primary-text">
            {t('bell.viewAll')}
          </Link>
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
