// Chi tiết (view mode): hiển thị text thay vì control disabled (FM-04). Xóa có xác nhận bằng cách nhập mã (UX-03).
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Authorized } from '@/foundation/platform/auth';
import { isApiError } from '@/foundation/platform/api';
import { useFormat } from '@/foundation/platform/i18n';
import { Button } from '@/foundation/ui/action/Button';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { StatusBadge } from '@/foundation/ui/display/StatusBadge';
import {
  DetailSection,
  FactStrip,
  FieldList,
  RecordHeader,
  RecordLayout,
  RelatedList,
} from '@/foundation/templates';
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
  // Danh sách liên quan chỉ là phụ: lỗi thì ẩn khối này, không chặn trang chính.
  const peers = useQuery({
    queryKey: ['users', 'peers', u?.role],
    queryFn: ({ signal }) => usersService.list({ role: u?.role, pageSize: 25 }, signal),
    enabled: !!u,
  });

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

  return (
    <div className="flex flex-col gap-5">
      <LoadState loading={q.isPending} error={q.error} onRetry={() => void q.refetch()}>
        {u && (
          <>
            <RecordHeader
              back={{ to: '/users', label: t('detail.back') }}
              title={u.name}
              code={u.code}
              actions={
                <>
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
                </>
              }
            />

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

            <FactStrip
              facts={[
                { label: t('columns.role'), value: t(`role.${u.role}`) },
                {
                  label: t('columns.status'),
                  value: (
                    <StatusBadge tone={u.status === 'active' ? 'success' : 'neutral'}>
                      {t(`status.${u.status}`)}
                    </StatusBadge>
                  ),
                },
                { label: t('columns.department'), value: u.department },
                { label: t('columns.creditLimit'), value: u.creditLimit },
              ]}
            />

            <RecordLayout
              main={
                <>
                  <DetailSection title={t('detail.sections.contact')}>
                    <FieldList
                      rows={[
                        { label: t('columns.email'), value: u.email },
                        {
                          label: t('columns.birthDate'),
                          value: u.birthDate ? fmt.date(u.birthDate) : null,
                        },
                      ]}
                    />
                  </DetailSection>
                  <DetailSection title={t('detail.sections.history')}>
                    <FieldList
                      rows={[
                        { label: t('detail.created'), value: fmt.dateTime(u.createdAt) },
                        { label: t('detail.updated'), value: fmt.dateTime(u.updatedAt) },
                      ]}
                    />
                  </DetailSection>
                </>
              }
              aside={
                peers.data && (
                  <RelatedList
                    title={t('detail.related.title', { role: t(`role.${u.role}`) })}
                    empty={t('detail.related.empty')}
                    items={peers.data.rows
                      .filter((r) => r.id !== u.id)
                      .slice(0, 5)
                      .map((r) => ({
                        id: r.id,
                        to: `/users/${encodeURIComponent(r.id)}`,
                        primary: r.name,
                        secondary: r.email,
                      }))}
                    more={{
                      to: `/users?f.role=${u.role}`,
                      label: t('detail.related.all', { count: peers.data.pageInfo.totalCount - 1 }),
                    }}
                  />
                )
              }
            />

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
