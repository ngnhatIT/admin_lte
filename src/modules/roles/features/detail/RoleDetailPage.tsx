// Chi tiết vai trò: vai trò hệ thống chỉ xem; vai trò tự tạo sửa/xóa theo quyền (roles.update, roles.delete).
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { isApiError } from '@/foundation/platform/api';
import { useFlashNotice } from '@/foundation/platform/useFlashNotice';
import { useToast } from '@/foundation/ui/feedback/Toast';
import { Authorized, useAuthorization } from '@/foundation/platform/auth';
import { useTabActive, useTabLabel } from '@/foundation/shell';
import { LoadState, RecordHeader } from '@/foundation/templates';
import { Button } from '@/foundation/ui/action/Button';
import { StatusBadge } from '@/foundation/ui/display/StatusBadge';
import { Alert } from '@/foundation/ui/feedback/Alert';
import { OutcomeBanner } from '@/foundation/ui/feedback/OutcomeBanner';
import { AlertDialog } from '@/foundation/ui/overlay/AlertDialog';
import { rolesService } from '../../api/roles.service';
import { RoleForm } from '../_shared/RoleForm';
import { toForm } from '../_shared/roleFormModel';

export default function RoleDetailPage() {
  const { t } = useTranslation('roles');
  const { id = '' } = useParams();
  const toast = useToast();
  useFlashNotice<'created' | 'updated'>((n) =>
    toast.show({ tone: 'success', title: t(`detail.notice.${n}`) }),
  );
  const { can } = useAuthorization();
  const q = useQuery({
    queryKey: ['roles', id],
    queryFn: ({ signal }) => rolesService.get(id, signal),
    gcTime: 0,
    staleTime: 0,
  });
  // Tab được giữ mounted (WS-10): quay lại tab thì lấy mới số người dùng và quyền, tránh số cũ.
  const tabActive = useTabActive();
  const { refetch } = q;
  useEffect(() => {
    if (tabActive) void refetch();
  }, [tabActive, refetch]);
  const r = q.data?.role;
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [outcome, setOutcome] = useState<{
    kind: 'failed' | 'unknown' | 'inUse';
    reference?: string;
  } | null>(null);
  const [checking, setChecking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // P0-4 (PC-25, FM-18): đang xóa hoặc chưa rõ kết quả thì không cho xóa lần nữa.
  const busy = deleting || outcome?.kind === 'unknown';
  useTabLabel(r && (r.system ? t(`role.${r.id}`, { defaultValue: r.name }) : r.name));

  const done = () => {
    void qc.invalidateQueries({ queryKey: ['roles'] });
    void qc.invalidateQueries({ queryKey: ['lookup'] }); // Yêu thích/Gần đây bỏ bản ghi đã xóa
    void navigate('/roles', { replace: true, state: { notice: 'deleted' } });
  };
  // UX-05/PC-25: mất kết quả thì không tự xóa lại; chỉ cho đọc kiểm tra vai trò còn không.
  const remove = async () => {
    if (busy) return;
    setDeleting(true);
    setOutcome(null);
    try {
      await rolesService.remove(id);
      done();
    } catch (e) {
      const code = isApiError(e) ? (e.code as string | undefined) : undefined;
      setOutcome({
        kind:
          code === 'ROLE_IN_USE'
            ? 'inUse'
            : isApiError(e) && e.outcome === 'unknown'
              ? 'unknown'
              : 'failed',
        reference: isApiError(e) ? e.correlationId : undefined,
      });
    } finally {
      setDeleting(false);
    }
  };
  const check = async () => {
    setChecking(true);
    try {
      await rolesService.get(id);
      setOutcome({ kind: 'failed' });
    } catch (e) {
      if (isApiError(e) && e.category === 'not-found') done();
    } finally {
      setChecking(false);
    }
  };

  const name = r && (r.system ? t(`role.${r.id}`, { defaultValue: r.name }) : r.name);
  return (
    <div className="flex flex-col gap-5">
      <LoadState ns="roles" loading={q.isPending} error={q.error} onRetry={() => void q.refetch()}>
        {r && q.data && (
          <>
            <RecordHeader
              back={{ to: '/roles', label: t('detail.back') }}
              title={name ?? ''}
              shortcut={{ type: 'roles', id: r.id }}
              actions={
                !r.system && (
                  <Authorized permission="roles.delete">
                    {() => (
                      <Button variant="danger" disabled={busy} onClick={() => setConfirmOpen(true)}>
                        {t('detail.delete')}
                      </Button>
                    )}
                  </Authorized>
                )
              }
            />
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <StatusBadge tone={r.system ? 'neutral' : 'info'}>
                {t(r.system ? 'detail.system' : 'detail.custom')}
              </StatusBadge>
              <span className="text-text-secondary">
                {t('detail.userCount', { count: r.userCount })}
              </span>
            </div>
            {r.system && <Alert tone="info">{t('detail.systemNote')}</Alert>}
            {outcome?.kind === 'inUse' && (
              <Alert tone="danger" title={t('detail.inUseTitle')}>
                {t('detail.inUseBody', { count: r.userCount })}
              </Alert>
            )}
            {outcome?.kind === 'failed' && (
              <Alert tone="danger" title={t('detail.deleteFailedTitle')}>
                {t('detail.deleteFailedBody')}
                {outcome.reference && (
                  <>
                    {' '}
                    {t('load.reference')}: <code className="font-mono">{outcome.reference}</code>
                  </>
                )}
              </Alert>
            )}
            {outcome?.kind === 'unknown' && (
              <OutcomeBanner
                title={t('detail.unknownTitle')}
                message={t('detail.unknownBody')}
                reference={outcome.reference ?? ''}
                referenceLabel={t('load.reference')}
                actions={
                  <Button size="sm" loading={checking} onClick={() => void check()}>
                    {t('detail.check')}
                  </Button>
                }
              />
            )}
            <AlertDialog
              open={confirmOpen}
              onOpenChange={setConfirmOpen}
              tone="danger"
              title={t('detail.deleteTitle', { name: r.name })}
              description={t('detail.deleteDescription')}
              confirmLabel={t('detail.deleteConfirm')}
              cancelLabel={t('detail.cancel')}
              confirmText={r.name}
              confirmTextLabel={t('detail.deleteType', { name: r.name })}
              onConfirm={() => void remove()}
            />
            <RoleForm
              key={r.id}
              mode="edit"
              initial={toForm(r)}
              catalog={q.data.catalog}
              role={r}
              readOnly={r.system || !can('roles.update')}
            />
          </>
        )}
      </LoadState>
    </div>
  );
}
