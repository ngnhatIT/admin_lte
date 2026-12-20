// Chi tiết (view mode): hiển thị text thay vì control disabled (FM-04). Xóa có xác nhận bằng cách nhập mã (UX-03).
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useTabLabel } from '@/foundation/shell';
import { Authorized, useAuthorization } from '@/foundation/platform/auth';
import { cardCls } from '@/foundation/ui/display/cardStyles';
import { Tabs } from '@/foundation/ui/display/Tabs';
import { AuditTimeline } from '@/modules/audit';
import { RolePermissionList } from '@/modules/roles';
import { isApiError } from '@/foundation/platform/api';
import { useFormat } from '@/foundation/platform/i18n';
import { Button } from '@/foundation/ui/action/Button';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { StatusBadge } from '@/foundation/ui/display/StatusBadge';
import {
  FactStrip,
  FieldList,
  RecordHeader,
  RecordLayout,
  RelatedList,
} from '@/foundation/templates';
import { Alert } from '@/foundation/ui/feedback/Alert';
import { OutcomeBanner } from '@/foundation/ui/feedback/OutcomeBanner';
import { AlertDialog } from '@/foundation/ui/overlay/AlertDialog';
import { useRoles } from '../_shared/useRoles';
import { usersService } from '../../api/users.service';
import { LoadState } from '../_shared/LoadState';
import { useUser } from '../_shared/useUser';

type Protected = 'LAST_ADMIN' | 'SELF_PROTECT';
type DeleteOutcome = {
  kind: 'failed' | 'unknown';
  reference?: string;
  /** R2: lý do server từ chối vì bảo vệ quản trị viên cuối / chính mình. */
  code?: Protected;
  /** Thao tác trạng thái đang chưa rõ kết quả (để "Kiểm tra lại" biết đích). */
  action?: StatusAction;
} | null;
const asProtected = (c?: string): Protected | undefined =>
  c === 'LAST_ADMIN' || c === 'SELF_PROTECT' ? c : undefined;
type StatusAction = 'lock' | 'unlock';

export default function UserDetailPage() {
  const { t } = useTranslation('users');
  const roles = useRoles();
  const fmt = useFormat();
  const { can } = useAuthorization();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { id = '' } = useParams();
  const notice = (useLocation().state as { notice?: 'created' | 'updated' } | null)?.notice;
  const q = useUser(id);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [outcome, setOutcome] = useState<DeleteOutcome>(null);
  const [checking, setChecking] = useState(false);
  const [lockOpen, setLockOpen] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [statusDone, setStatusDone] = useState<StatusAction | null>(null);
  const [statusFail, setStatusFail] = useState<DeleteOutcome>(null);
  const [statusNote, setStatusNote] = useState<'notDone' | 'checkFailed' | null>(null);
  const [deleting, setDeleting] = useState(false);
  const u = q.data;
  // P0-4 (PC-25, FM-18): đang chạy hoặc chưa rõ kết quả thì khóa mọi thao tác ghi, kể cả thao tác khác.
  const busy =
    statusBusy || deleting || outcome?.kind === 'unknown' || statusFail?.kind === 'unknown';
  useTabLabel(u?.name);
  // Danh sách liên quan chỉ là phụ: lỗi thì ẩn khối này, không chặn trang chính.
  const peers = useQuery({
    queryKey: ['users', 'peers', u?.role],
    queryFn: ({ signal }) => usersService.list({ role: u?.role, pageSize: 25 }, signal),
    enabled: !!u,
  });

  const done = () => {
    qc.removeQueries({ queryKey: ['users'] });
    void qc.invalidateQueries({ queryKey: ['lookup'] }); // Yêu thích/Gần đây bỏ bản ghi đã xóa
    void navigate('/users', { replace: true });
  };
  const remove = async () => {
    if (busy) return;
    setDeleting(true);
    setOutcome(null);
    try {
      await usersService.remove(id);
      done();
    } catch (e) {
      // UX-05: mất kết quả thì không tự xóa lại; cho phép kiểm tra (đọc) xem bản ghi còn không.
      setOutcome({
        kind: isApiError(e) && e.outcome === 'unknown' ? 'unknown' : 'failed',
        reference: isApiError(e) ? e.correlationId : undefined,
        code: isApiError(e) ? asProtected(e.code) : undefined,
      });
    } finally {
      setDeleting(false);
    }
  };
  // Đổi trạng thái (khóa/mở khóa): không tự gửi lại khi chưa rõ kết quả (PC-25); người dùng tải lại để kiểm tra.
  const changeStatus = async (action: StatusAction) => {
    if (!u || busy) return;
    setStatusBusy(true);
    setStatusFail(null);
    setStatusDone(null);
    setStatusNote(null);
    try {
      if (action === 'lock') {
        const { results } = await usersService.bulk('lock', [u.id]);
        if (!results[0]?.ok) {
          setStatusFail({ kind: 'failed', code: asProtected(results[0]?.code) });
          return;
        }
      } else {
        await usersService.update(u.id, { status: 'active' }, u.version);
      }
      await qc.invalidateQueries({ queryKey: ['users'] });
      setStatusDone(action);
    } catch (e) {
      setStatusFail({
        kind: isApiError(e) && e.outcome === 'unknown' ? 'unknown' : 'failed',
        reference: isApiError(e) ? e.correlationId : undefined,
        code: isApiError(e) ? asProtected(e.code) : undefined,
        action,
      });
    } finally {
      setStatusBusy(false);
    }
  };
  // "Kiểm tra lại" sau khi chưa rõ kết quả: chỉ đọc, không gửi lại (PC-25).
  const checkStatus = async () => {
    const action = statusFail?.action;
    setChecking(true);
    setStatusNote(null);
    try {
      const { data: cur } = await q.refetch();
      if (!cur) throw new Error('empty');
      const applied = cur.status === (action === 'lock' ? 'locked' : 'active');
      setStatusFail(null);
      if (applied && action) setStatusDone(action);
      else setStatusNote('notDone');
    } catch {
      setStatusNote('checkFailed'); // vẫn chưa rõ kết quả: giữ khóa thao tác
    } finally {
      setChecking(false);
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
              avatar={{ name: u.name }}
              shortcut={{ type: 'users', id: u.id }}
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
                  {u.status === 'active' ? (
                    <Authorized permission="users.lock">
                      {() => (
                        <Button
                          variant="secondary"
                          loading={statusBusy}
                          disabled={busy}
                          onClick={() => setLockOpen(true)}
                        >
                          {t('detail.lock')}
                        </Button>
                      )}
                    </Authorized>
                  ) : (
                    <Authorized permission="users.lock">
                      {() => (
                        <Button
                          variant="secondary"
                          loading={statusBusy}
                          disabled={busy}
                          onClick={() => void changeStatus('unlock')}
                        >
                          {t('detail.unlock')}
                        </Button>
                      )}
                    </Authorized>
                  )}
                  <Authorized permission="users.delete">
                    {() => (
                      <Button variant="danger" disabled={busy} onClick={() => setConfirmOpen(true)}>
                        {t('detail.delete')}
                      </Button>
                    )}
                  </Authorized>
                </>
              }
            />

            {notice && <Alert tone="success">{t(`detail.notice.${notice}`)}</Alert>}
            {statusDone && <Alert tone="success">{t(`detail.status.${statusDone}`)}</Alert>}
            {statusNote && (
              <Alert tone={statusNote === 'notDone' ? 'info' : 'warning'}>
                {t(`detail.status.${statusNote}`)}
              </Alert>
            )}
            {statusFail?.kind === 'unknown' && (
              <OutcomeBanner
                title={t('detail.status.unknownTitle')}
                message={t('detail.status.unknownBody')}
                reference={statusFail.reference ?? ''}
                referenceLabel={t('load.reference')}
                actions={
                  <Button size="sm" loading={checking} onClick={() => void checkStatus()}>
                    {t('detail.check')}
                  </Button>
                }
              />
            )}
            {statusFail?.kind === 'failed' && (
              <Alert tone="danger" title={t(`detail.status.${statusFail.kind}Title`)}>
                {statusFail.code
                  ? t(`detail.protected.${statusFail.code}`)
                  : t(`detail.status.${statusFail.kind}Body`)}
                {statusFail.reference && (
                  <>
                    {' '}
                    {t('load.reference')}: <code className="font-mono">{statusFail.reference}</code>
                  </>
                )}
              </Alert>
            )}
            {outcome?.kind === 'failed' && (
              <Alert tone="danger" title={t('detail.deleteFailedTitle')}>
                {outcome.code
                  ? t(`detail.protected.${outcome.code}`)
                  : t('detail.deleteFailedBody')}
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
                { label: t('columns.role'), value: roles.label(u.role) },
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
                <section aria-label={t('detail.tabs.label')} className={cardCls}>
                  <Tabs
                    label={t('detail.tabs.label')}
                    tabs={[
                      {
                        id: 'info',
                        label: t('detail.tabs.info'),
                        content: (
                          <div className="flex flex-col gap-4">
                            <div>
                              <h2 className="text-text text-sm font-semibold">
                                {t('detail.sections.contact')}
                              </h2>
                              <FieldList
                                rows={[
                                  { label: t('columns.email'), value: u.email },
                                  {
                                    label: t('columns.birthDate'),
                                    value: u.birthDate ? fmt.date(u.birthDate) : null,
                                  },
                                ]}
                              />
                            </div>
                            <div>
                              <h2 className="text-text text-sm font-semibold">
                                {t('detail.sections.history')}
                              </h2>
                              <FieldList
                                rows={[
                                  { label: t('detail.created'), value: fmt.dateTime(u.createdAt) },
                                  { label: t('detail.updated'), value: fmt.dateTime(u.updatedAt) },
                                ]}
                              />
                            </div>
                          </div>
                        ),
                      },
                      // Tab chỉ có khi đủ quyền xem dữ liệu nguồn (nhật ký, vai trò).
                      ...(can('audit.read')
                        ? [
                            {
                              id: 'activity',
                              label: t('detail.tabs.activity'),
                              content: (
                                <AuditTimeline
                                  source={{
                                    kind: 'record',
                                    resourceType: 'users',
                                    resourceRef: u.code,
                                  }}
                                />
                              ),
                            },
                          ]
                        : []),
                      ...(can('roles.read')
                        ? [
                            {
                              id: 'permissions',
                              label: t('detail.tabs.permissions'),
                              content: <RolePermissionList roleId={u.role} />,
                            },
                          ]
                        : []),
                    ]}
                  />
                </section>
              }
              aside={
                peers.data && (
                  <RelatedList
                    title={t('detail.related.title', { role: roles.label(u.role) })}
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
              open={lockOpen}
              onOpenChange={setLockOpen}
              title={t('detail.lockTitle', { name: u.name })}
              description={t('detail.lockDescription')}
              confirmLabel={t('detail.lockConfirm')}
              cancelLabel={t('bulk.cancel')}
              onConfirm={() => void changeStatus('lock')}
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
