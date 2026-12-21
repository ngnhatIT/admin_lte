import { useQuery } from '@tanstack/react-query';
import {
  Ban,
  Check,
  History,
  Lock,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  Send,
  Trash2,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_TIME_ZONE, useFormat } from '@/foundation/platform/i18n';
import { LoadState } from '@/foundation/templates';
import { EmptyState } from '@/foundation/ui/display/EmptyState';
import { Timeline } from '@/foundation/ui/display/Timeline';
import type { StatBoxTone } from '@/foundation/ui/display/solidTones';
import { auditService } from '../../api/audit.service';
import type { AuditEvent, AuditResource } from '../../api/types';

const ACTION: Record<string, { icon: LucideIcon; tone: StatBoxTone }> = {
  'sign-in': { icon: LogIn, tone: 'primary' },
  'sign-out': { icon: LogOut, tone: 'primary' },
  create: { icon: Plus, tone: 'success' },
  update: { icon: Pencil, tone: 'info' },
  delete: { icon: Trash2, tone: 'danger' },
  lock: { icon: Lock, tone: 'warning' },
  submit: { icon: Send, tone: 'info' },
  approve: { icon: Check, tone: 'success' },
  reject: { icon: X, tone: 'danger' },
  cancel: { icon: Ban, tone: 'warning' },
};
const LIMIT = 20;

export type AuditTimelineSource =
  { kind: 'mine' } | { kind: 'record'; resourceType: AuditResource; resourceRef: string };

/** Dòng thời gian nhật ký cho tab Hoạt động (Hồ sơ v2, trang chi tiết). 20 sự kiện mới nhất. */
export function AuditTimeline({ source }: { source: AuditTimelineSource }) {
  const { t } = useTranslation('audit');
  const fmt = useFormat();
  // Giá trị mã (role, status) dịch theo ngôn ngữ như bảng nhật ký; giá trị dữ liệu giữ nguyên.
  const val = (v: string) => t(`value.${v}`, { defaultValue: v });
  const q = useQuery({
    queryKey: ['audit', 'timeline', source],
    queryFn: async ({ signal }): Promise<AuditEvent[]> =>
      source.kind === 'mine'
        ? (await auditService.mine(LIMIT, signal)).rows
        : (
            await auditService.list(
              {
                resourceType: source.resourceType,
                resourceRef: source.resourceRef,
                sort: 'at:desc',
                pageSize: 25,
              },
              signal,
            )
          ).rows.slice(0, LIMIT),
  });
  // Ngày nhóm theo cùng múi giờ với fmt.dateTime (fmt.date chỉ đọc phần YYYY-MM-DD của chuỗi).
  const localDay = new Intl.DateTimeFormat('en-CA', { timeZone: DEFAULT_TIME_ZONE });
  return (
    <LoadState ns="audit" loading={q.isPending} error={q.error} onRetry={() => void q.refetch()}>
      {q.data?.length === 0 ? (
        <EmptyState variant="empty" title={t('timeline.empty')} />
      ) : (
        <Timeline
          items={(q.data ?? []).map((e) => {
            const date = fmt.date(localDay.format(new Date(e.at)));
            const a = ACTION[e.action] ?? { icon: History, tone: 'info' as const };
            return {
              id: e.id,
              group: date,
              // Giờ = phần còn lại sau ngày của chuỗi ngày-giờ đã định dạng theo locale.
              time: fmt
                .dateTime(e.at)
                .replace(date, '')
                .replace(/^[,\s]+/, ''),
              icon: a.icon,
              tone: e.result === 'success' ? a.tone : e.result === 'denied' ? 'warning' : 'danger',
              content: (
                <span className="break-words">
                  {e.actor} · {t(`action.${e.action}`, { defaultValue: e.action })}
                  {e.resourceRef &&
                    ` · ${t(`resource.${e.resourceType}`, { defaultValue: e.resourceType })} ${e.resourceRef}`}
                  {e.change &&
                    ` · ${t(`field.${e.change.field}`, { defaultValue: e.change.field })}: ${val(e.change.from)} → ${val(e.change.to)}`}
                  {e.result !== 'success' && (
                    <span className={e.result === 'failed' ? 'text-danger-fg' : 'text-warning-fg'}>
                      {' '}
                      · {t(`result.${e.result}`)}
                    </span>
                  )}
                </span>
              ),
            };
          })}
        />
      )}
    </LoadState>
  );
}
