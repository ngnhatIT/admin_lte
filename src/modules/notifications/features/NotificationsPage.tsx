import { useEffect } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useFormat } from '@/foundation/platform/i18n';
import { LoadState } from '@/foundation/templates';
import { Button } from '@/foundation/ui/action/Button';
import { cardCls } from '@/foundation/ui/display/cardStyles';
import { EmptyState } from '@/foundation/ui/display/EmptyState';
import { Alert } from '@/foundation/ui/feedback/Alert';
import { RadioGroup } from '@/foundation/ui/input/RadioGroup';
import { notificationsService, type NotificationFilter } from '../api';
import { messageOf, targetOf } from '../message';
import { NOTIFICATIONS_KEY, useMarkRead, useNotificationsSync } from '../sync';

const FILTERS: NotificationFilter[] = ['all', 'unread', 'read'];
const SIZE = 20;

/** /notifications: danh sách, lọc đã đọc/chưa đọc, đánh dấu đã đọc (design §5.5). */
export default function NotificationsPage() {
  const { t } = useTranslation('notifications');
  const fmt = useFormat();
  useNotificationsSync();
  const markRead = useMarkRead();
  // P2: bộ lọc và trang nằm trên URL (F5/Back giữ nguyên).
  const [sp, setSp] = useSearchParams();
  const rawFilter = sp.get('filter') as NotificationFilter;
  const filter = FILTERS.includes(rawFilter) ? rawFilter : 'all';
  const page = Math.max(1, Math.floor(Number(sp.get('page'))) || 1);
  const go = (f: NotificationFilter, p: number) =>
    setSp(
      {
        ...(f !== 'all' ? { filter: f } : {}),
        ...(p > 1 ? { page: String(p) } : {}),
      },
      { replace: true },
    );
  const setPage = (p: number) => go(filter, p);
  const q = useQuery({
    queryKey: [...NOTIFICATIONS_KEY, 'page', filter, page],
    queryFn: ({ signal }) => notificationsService.list({ filter, page, size: SIZE }, signal),
    placeholderData: keepPreviousData,
  });
  const pages = Math.max(1, Math.ceil((q.data?.total ?? 0) / SIZE));
  const unread = q.data?.unreadCount ?? 0;
  // Đánh dấu đã đọc làm trang hiện tại không còn dữ liệu thì lùi về trang cuối, không kẹt ở trang rỗng.
  useEffect(() => {
    if (q.data && !q.isPlaceholderData && page > pages) go(filter, pages);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data, q.isPlaceholderData, page, pages]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-text text-xl font-semibold">{t('title')}</h1>
        <Button
          variant="secondary"
          disabled={!unread}
          loading={markRead.isPending}
          onClick={() => markRead.mutate({ all: true })}
        >
          {t('markAll')}
        </Button>
      </div>
      {markRead.isError && <Alert tone="danger">{t('markFailed')}</Alert>}
      <section aria-labelledby="notif-list" className={cardCls}>
        <div className="border-border flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <h2 id="notif-list" className="text-text text-base font-semibold">
            {t('list', { count: q.data?.total ?? 0 })}
          </h2>
          <RadioGroup
            label={t('filter.label')}
            className="[&>div]:flex-row [&>div]:flex-wrap [&>div]:gap-4"
            value={filter}
            onValueChange={(v) => {
              go(v as NotificationFilter, 1);
            }}
            options={FILTERS.map((f) => ({ value: f, label: t(`filter.${f}`) }))}
          />
        </div>
        <div className="p-4">
          <LoadState
            ns="notifications"
            loading={q.isPending}
            error={q.error}
            onRetry={() => void q.refetch()}
          >
            {q.data?.rows.length === 0 ? (
              <EmptyState
                variant={filter === 'all' ? 'empty' : 'no-results'}
                title={t(filter === 'all' ? 'empty.title' : 'empty.filtered')}
              />
            ) : (
              <ul className="flex flex-col">
                {q.data?.rows.map((n) => (
                  <li
                    key={n.id}
                    className="border-border flex flex-wrap items-start gap-3 border-b py-3 last:border-b-0"
                  >
                    <span
                      aria-hidden
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? 'bg-border' : 'bg-solid-primary'}`}
                    />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <Link
                        to={targetOf(n)}
                        // RA-03: mở thông báo là đã đọc, giống chuông ở header.
                        onClick={() => {
                          if (!n.read) markRead.mutate({ ids: [n.id] });
                        }}
                        className={`text-primary-text break-words hover:underline ${n.read ? '' : 'font-semibold'}`}
                      >
                        {!n.read && <span className="sr-only">{t('unread')}: </span>}
                        {messageOf(t, n)}
                      </Link>
                      <span className="text-text-secondary text-xs">{fmt.dateTime(n.at)}</span>
                    </div>
                    {!n.read && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={markRead.isPending}
                        onClick={() => markRead.mutate({ ids: [n.id] })}
                      >
                        {t('markOne')}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </LoadState>
        </div>
        {pages > 1 && (
          <nav
            aria-label={t('pager.label')}
            className="border-border flex items-center justify-end gap-2 border-t px-4 py-3 text-sm"
          >
            <Button
              size="sm"
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              {t('pager.prev')}
            </Button>
            <span className="text-text-secondary">{t('pager.status', { page, pages })}</span>
            <Button
              size="sm"
              variant="secondary"
              disabled={page >= pages}
              onClick={() => setPage(page + 1)}
            >
              {t('pager.next')}
            </Button>
          </nav>
        )}
      </section>
    </div>
  );
}
