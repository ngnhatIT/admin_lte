// Chi tiết (view mode): hiển thị text thay vì control disabled (FM-04). Xóa có xác nhận bằng cách nhập mã (UX-03).
import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Authorized } from '@/foundation/platform/auth';
import { isApiError } from '@/foundation/platform/api';
import { EMPTY, useFormat } from '@/foundation/platform/i18n';
import { Button } from '@/foundation/ui/action/Button';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { StatusBadge } from '@/foundation/ui/display/StatusBadge';
import { Alert } from '@/foundation/ui/feedback/Alert';
import { OutcomeBanner } from '@/foundation/ui/feedback/OutcomeBanner';
import { AlertDialog } from '@/foundation/ui/overlay/AlertDialog';
import { usersService } from '../../api/users.service';
import { LoadState } from '../_shared/LoadState';
import { useUser } from '../_shared/useUser';

type DeleteOutcome = { kind: 'failed' | 'unknown'; reference?: string } | null;

export default function UserDetailPage() {
  const { t } = useTranslation('users');
  const fmt = useFormat();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { id = '' } = useParams();
  const notice = (useLocation().state as { notice?: 'created' | 'updated' } | null)?.notice;
  const q = useUser(id);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [outcome, setOutcome] = useState<DeleteOutcome>(null);
  const [checking, setChecking] = useState(false);
  const u = q.data;

  const done = () => {
    qc.removeQueries({ queryKey: ['users'] });
    void navigate('/users', { replace: true });
  };
  const remove = async () => {
    setOutcome(null);
    try {
      await usersService.remove(id);
      done();
    } catch (e) {
      // UX-05: mất kết quả thì không tự xóa lại; cho phép kiểm tra (đọc) xem bản ghi còn không.
      setOutcome({
        kind: isApiError(e) && e.outcome === 'unknown' ? 'unknown' : 'failed',
        reference: isApiError(e) ? e.correlationId : undefined,
      });
    }
  };
  const check = async () => {
    setChecking(true);
    try {
      await usersService.get(id);
      setOutcome({ kind: 'failed' }); // còn tồn tại: chắc chắn chưa xóa
    } catch (e) {
      if (isApiError(e) && e.category === 'not-found') done();
    } finally {
      setChecking(false);
    }
  };

  const row = (label: string, value: ReactNode) => (
    <div className="border-border grid gap-1 border-b py-3 sm:grid-cols-[12rem_1fr]">
      <dt className="text-text-secondary text-sm">{label}</dt>
      <dd className="text-text text-sm break-words">
        {value === null || value === '' ? EMPTY : value}
      </dd>
    </div>
  );

  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <LoadState loading={q.isPending} error={q.error} onRetry={() => void q.refetch()}>
        {u && (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-text text-xl font-semibold break-words">{u.name}</h1>
                <p className="text-text-secondary font-mono text-sm">{u.code}</p>
                {/* R-02: ngày tạo/cập nhật là metadata, gom thành một dòng phụ dưới tiêu đề. */}
                <p className="text-text-secondary text-sm">
                  {t('detail.meta', {
                    created: fmt.dateTime(u.createdAt),
                    updated: fmt.dateTime(u.updatedAt),
                  })}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Authorized permission="users.update">
                  {() => (
                    <Link
                      to={`/users/${encodeURIComponent(u.id)}/edit`}
                      className={buttonClasses('secondary', 'md', false)}
                    >
                      {t('detail.edit')}
                    </Link>
                  )}
                </Authorized>
                <Authorized permission="users.create">
                  {() => (
                    <Link
                      to={`/users/new?from=${encodeURIComponent(u.id)}`}
                      className={buttonClasses('secondary', 'md', false)}
                    >
                      {t('detail.duplicate')}
                    </Link>
                  )}
                </Authorized>
                <Authorized permission="users.delete">
                  {() => (
                    <Button variant="danger" onClick={() => setConfirmOpen(true)}>
                      {t('detail.delete')}
                    </Button>
                  )}
                </Authorized>
              </div>
            </div>

            {notice && <Alert tone="success">{t(`detail.notice.${notice}`)}</Alert>}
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

            <dl>
              {row(t('columns.email'), u.email)}
              {row(t('columns.role'), t(`role.${u.role}`))}
              {row(
                t('columns.status'),
                <StatusBadge tone={u.status === 'active' ? 'success' : 'neutral'}>
                  {t(`status.${u.status}`)}
                </StatusBadge>,
              )}
              {row(t('columns.department'), u.department)}
              {row(t('columns.creditLimit'), u.creditLimit)}
              {row(t('columns.birthDate'), u.birthDate ? fmt.date(u.birthDate) : null)}
            </dl>

            <AlertDialog
              open={confirmOpen}
              onOpenChange={setConfirmOpen}
              tone="danger"
              title={t('detail.deleteTitle', { name: u.name })}
              description={t('detail.deleteDescription')}
              confirmLabel={t('detail.deleteConfirm')}
              cancelLabel={t('bulk.cancel')}
              confirmText={u.code}
              confirmTextLabel={t('detail.deleteTypeCode', { code: u.code })}
              onConfirm={() => void remove()}
            />
          </>
        )}
      </LoadState>
    </div>
  );
}
