// Ma trận vai trò × quyền (chỉ đọc). Backend là nguồn sự thật; trình soạn vai trò là P1 (spec §1.3).
import { Check, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Authorized, useSession } from '@/foundation/platform/auth';
import { useFlashNotice } from '@/foundation/platform/useFlashNotice';
import { useToast } from '@/foundation/ui/feedback/Toast';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { LoadState } from '@/foundation/templates';
import { rolesService } from '../../api/roles.service';

export default function RolesPage() {
  const { t } = useTranslation('roles');
  const { session } = useSession();
  const q = useQuery({ queryKey: ['roles'], queryFn: ({ signal }) => rolesService.matrix(signal) });
  const mine = session?.user.role;
  const toast = useToast();
  useFlashNotice<'deleted'>((n) => toast.show({ tone: 'success', title: t(`detail.notice.${n}`) }));

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-text text-xl font-semibold">{t('title')}</h1>
        <Authorized permission="roles.create">
          {() => (
            <Link to="/roles/new" className={buttonClasses('primary', 'md', false)}>
              <Plus aria-hidden className="size-4" />
              {t('create')}
            </Link>
          )}
        </Authorized>
      </div>
      <LoadState ns="roles" loading={q.isPending} error={q.error} onRetry={() => void q.refetch()}>
        {q.data && (
          <div
            tabIndex={0}
            role="region"
            aria-label={t('caption')}
            className="border-border bg-surface shadow-card relative w-full max-w-full overflow-auto rounded-lg border"
          >
            <table className="w-full min-w-[40rem] border-collapse text-sm">
              <caption className="sr-only">{t('caption')}</caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="bg-surface-muted border-border text-text h-10 border-b px-4 text-left font-semibold"
                  >
                    {t('permission')}
                  </th>
                  {q.data.roles.map((r) => (
                    <th
                      key={r.id}
                      scope="col"
                      className="bg-surface-muted border-border text-text h-10 border-b px-4 text-center font-semibold"
                    >
                      <Link
                        to={`/roles/${encodeURIComponent(r.id)}`}
                        className="text-primary-text hover:underline"
                      >
                        {t(`role.${r.id}`, { defaultValue: r.name })}
                      </Link>
                      {r.id === mine && (
                        <span className="text-primary-text ml-1 text-xs font-normal">
                          ({t('you')})
                        </span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {q.data.permissions.map((p) => {
                  const [res = p, act = ''] = p.split('.');
                  return (
                    <tr key={p} className="border-border border-b last:border-b-0">
                      <th scope="row" className="px-4 py-2.5 text-left font-normal">
                        <span className="text-text">
                          {t(`resource.${res}`, { defaultValue: res })}
                        </span>
                        <span className="text-text-secondary">
                          {' · '}
                          {t(`action.${act}`, { defaultValue: act })}
                        </span>
                      </th>
                      {q.data.roles.map((r) => {
                        const on = r.permissions.includes(p);
                        return (
                          <td key={r.id} className="px-4 py-2.5 text-center">
                            {on ? (
                              <Check aria-hidden className="text-success-fg mx-auto size-4" />
                            ) : (
                              <span aria-hidden className="text-disabled-fg">
                                —
                              </span>
                            )}
                            <span className="sr-only">{t(on ? 'granted' : 'notGranted')}</span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </LoadState>
    </div>
  );
}
