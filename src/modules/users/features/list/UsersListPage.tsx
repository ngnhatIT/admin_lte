// Màn "Người dùng — danh sách": DataGrid server-side + bulk khóa/xóa có xác nhận phạm vi (DG-10, DG-14, UX-17).
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import {
  DataGrid,
  MOCK_WATERMARK,
  type GridColumn,
  type GridFetcher,
  type SelectionApi,
} from '@/foundation/enterprise/grid';
import { Authorized, useAuthorization } from '@/foundation/platform/auth';
import { useFlashNotice } from '@/foundation/platform/useFlashNotice';
import { useToast } from '@/foundation/ui/feedback/Toast';
import { isApiError } from '@/foundation/platform/api';
import { isMockMode } from '@/foundation/platform/mode';
import { buttonClasses } from '@/foundation/ui/action/buttonStyles';
import { Button } from '@/foundation/ui/action/Button';
import { Avatar } from '@/foundation/ui/display/Avatar';
import { StatusBadge } from '@/foundation/ui/display/StatusBadge';
import { Alert } from '@/foundation/ui/feedback/Alert';
import { AlertDialog } from '@/foundation/ui/overlay/AlertDialog';
import { useRoles } from '../_shared/useRoles';
import { usersService } from '../../api/users.service';
import {
  type BulkAction,
  type BulkItemResult,
  type User,
  type UserRole,
  type UserStatus,
} from '../../api/types';

const STATUSES: UserStatus[] = ['active', 'locked'];

/** Ổn định theo module: grid refetch khi đổi identity. */
const fetcher: GridFetcher<User> = async (q, signal) => {
  const page = await usersService.list(
    {
      search: q.search,
      role: (q.filters.role as UserRole | undefined) || undefined,
      status: (q.filters.status as UserStatus | undefined) || undefined,
      sort: q.sort.map((s) => `${s.id}:${s.desc ? 'desc' : 'asc'}`).join(',') || undefined,
      page: q.page,
      pageSize: q.pageSize,
    },
    signal,
  );
  return { rows: page.rows, totalCount: page.pageInfo.totalCount };
};

type Outcome =
  | { kind: 'ok'; action: BulkAction; count: number }
  | { kind: 'partial'; ok: number; failed: BulkItemResult[] }
  | { kind: 'failed' | 'unknown'; reference?: string };

interface Pending {
  action: BulkAction;
  ids: string[];
  clear: () => void;
}

export default function UsersListPage() {
  const { t, i18n } = useTranslation('users');
  const { can } = useAuthorization();
  const [pending, setPending] = useState<Pending | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [reload, setReload] = useState(0);
  const [running, setRunning] = useState(false);
  // P0-4: đang chạy hoặc chưa rõ kết quả thì khóa thanh bulk, không gửi trùng (PC-25, FM-18).
  const blocked = running || outcome?.kind === 'unknown';
  const roles = useRoles();

  const columns = useMemo<GridColumn<User>[]>(
    () => [
      {
        id: 'code',
        header: t('columns.code'),
        type: 'code',
        accessor: (u) => u.code,
        sortable: true,
        required: true,
        width: 140,
      },
      {
        id: 'name',
        header: t('columns.name'),
        type: 'text',
        accessor: (u) => u.name,
        sortable: true,
        required: true,
        maxWidth: 240,
        cell: (u) => (
          <span className="flex min-w-0 items-center gap-2">
            <Avatar name={u.name} size="sm" />
            <Link
              to={`/users/${encodeURIComponent(u.id)}`}
              title={u.name}
              className="text-primary-text truncate rounded-sm hover:underline"
            >
              {u.name}
            </Link>
          </span>
        ),
      },
      {
        id: 'email',
        header: t('columns.email'),
        type: 'text',
        accessor: (u) => u.email,
        sortable: true,
        maxWidth: 200,
      },
      {
        id: 'role',
        header: t('columns.role'),
        type: 'enum',
        accessor: (u) => u.role,
        exportValue: (u) => roles.label(u.role),
        sortable: true,
        cell: (u) => roles.label(u.role),
      },
      {
        id: 'status',
        header: t('columns.status'),
        type: 'enum',
        accessor: (u) => u.status,
        exportValue: (u) => t(`status.${u.status}`),
        sortable: true,
        cell: (u) => (
          <StatusBadge tone={u.status === 'active' ? 'success' : 'neutral'}>
            {t(`status.${u.status}`)}
          </StatusBadge>
        ),
      },
      {
        id: 'department',
        header: t('columns.department'),
        type: 'text',
        accessor: (u) => u.department,
        sortable: true,
      },
      {
        id: 'creditLimit',
        header: t('columns.creditLimit'),
        type: 'decimal',
        accessor: (u) => u.creditLimit,
        sortable: true,
      },
      {
        id: 'birthDate',
        header: t('columns.birthDate'),
        type: 'date',
        accessor: (u) => u.birthDate,
        defaultVisible: false,
      },
      {
        id: 'createdAt',
        header: t('columns.createdAt'),
        type: 'datetime',
        accessor: (u) => u.createdAt,
        sortable: true,
        defaultVisible: false,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, i18n.language, roles],
  );

  const filters = useMemo(
    () => [
      {
        id: 'role',
        label: t('grid.filterRole'),
        options: roles.options,
      },
      {
        id: 'status',
        label: t('grid.filterStatus'),
        options: STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, i18n.language, roles.options],
  );

  const run = async (p: Pending) => {
    if (blocked) return;
    setRunning(true);
    setOutcome(null);
    try {
      const { results } = await usersService.bulk(p.action, p.ids);
      const failed = results.filter((r) => !r.ok);
      setOutcome(
        failed.length === 0
          ? { kind: 'ok', action: p.action, count: results.length }
          : { kind: 'partial', ok: results.length - failed.length, failed },
      );
      p.clear();
    } catch (e) {
      // UX-05/PC-25: mất kết quả thì không tự gửi lại; yêu cầu người dùng kiểm tra.
      setOutcome({
        kind: isApiError(e) && e.outcome === 'unknown' ? 'unknown' : 'failed',
        reference: isApiError(e) ? e.correlationId : undefined,
      });
    } finally {
      setRunning(false);
    }
    setReload((n) => n + 1);
  };

  const bulkActions = (selection: SelectionApi) => (
    <>
      <Authorized permission="users.lock">
        {({ disabled, describedBy }) => (
          <Button
            size="sm"
            disabled={disabled || blocked}
            aria-describedby={describedBy}
            onClick={() =>
              setPending({ action: 'lock', ids: [...selection.ids], clear: selection.clear })
            }
          >
            {t('bulk.lock')}
          </Button>
        )}
      </Authorized>
      <Authorized permission="users.delete">
        {({ disabled, describedBy }) => (
          <Button
            size="sm"
            variant="danger"
            disabled={disabled || blocked}
            aria-describedby={describedBy}
            onClick={() =>
              setPending({ action: 'delete', ids: [...selection.ids], clear: selection.clear })
            }
          >
            {t('bulk.delete')}
          </Button>
        )}
      </Authorized>
    </>
  );

  // Cùng một lời mời ở thanh công cụ và ở trạng thái rỗng (§2.2.2); không có quyền tạo thì không hiện.
  const createLink = can('users.create') ? (
    <Link to="/users/new" className={buttonClasses('primary', 'md', false)}>
      <Plus aria-hidden className="size-4" />
      {t('create')}
    </Link>
  ) : undefined;
  const n = pending?.ids.length ?? 0;
  const toast = useToast();
  useFlashNotice<'deleted'>((n) => toast.show({ tone: 'success', title: t(`detail.notice.${n}`) }));
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('title')}</h1>

      {outcome && (
        <OutcomeAlert
          outcome={outcome}
          onClose={() => setOutcome(null)}
          // Đọc lại danh sách chính là kiểm tra lại (chỉ đọc); xong thì mở khóa thanh bulk.
          onReload={() => {
            setReload((x) => x + 1);
            setOutcome(null);
          }}
        />
      )}

      <DataGrid<User>
        gridId="users"
        caption={t('grid.caption')}
        urlSync
        savedViews
        columns={columns}
        fetcher={fetcher}
        getRowId={(u) => u.id}
        getRowLabel={(u) => u.name}
        filters={filters}
        bulkActions={bulkActions}
        reloadSignal={reload}
        exportAs={
          can('users.export')
            ? {
                filename: 'users.csv',
                watermark: isMockMode ? MOCK_WATERMARK : undefined,
              }
            : undefined
        }
        emptyTitle={t('grid.empty')}
        emptyAction={createLink}
        toolbarActions={createLink}
      />

      {pending && (
        <AlertDialog
          open
          onOpenChange={(o) => !o && setPending(null)}
          title={t(pending.action === 'lock' ? 'bulk.lockTitle' : 'bulk.deleteTitle', { count: n })}
          description={t(
            pending.action === 'lock' ? 'bulk.lockDescription' : 'bulk.deleteDescription',
          )}
          confirmLabel={t(pending.action === 'lock' ? 'bulk.lockConfirm' : 'bulk.deleteConfirm', {
            count: n,
          })}
          cancelLabel={t('bulk.cancel')}
          tone={pending.action === 'delete' ? 'danger' : 'default'}
          confirmText={pending.action === 'delete' ? t('bulk.deleteWord') : undefined}
          confirmTextLabel={pending.action === 'delete' ? t('bulk.deleteWordLabel') : undefined}
          onConfirm={() => void run(pending)}
        />
      )}
    </div>
  );
}

function OutcomeAlert({
  outcome,
  onClose,
  onReload,
}: {
  outcome: Outcome;
  onClose: () => void;
  onReload: () => void;
}) {
  const { t } = useTranslation('users');
  const close = { onClose, closeLabel: t('bulk.close') };
  if (outcome.kind === 'ok') {
    return (
      <Alert tone="success" {...close}>
        {t('bulk.allOk', { count: outcome.count, action: t(`bulk.done.${outcome.action}`) })}
      </Alert>
    );
  }
  if (outcome.kind === 'partial') {
    return (
      <Alert
        tone="warning"
        title={t('bulk.partialTitle', { ok: outcome.ok, failed: outcome.failed.length })}
        {...close}
      >
        <ul className="list-disc pl-5">
          {outcome.failed.map((f) => (
            <li key={f.id}>
              {t('bulk.failedItem', {
                id: f.label ?? t('bulk.unknownItem'),
                reason: t(`bulk.reason.${f.code ?? 'NOT_FOUND'}`),
              })}
            </li>
          ))}
        </ul>
      </Alert>
    );
  }
  const unknown = outcome.kind === 'unknown';
  return (
    <Alert
      tone={unknown ? 'info' : 'danger'}
      title={t(unknown ? 'bulk.unknownTitle' : 'bulk.failedTitle')}
      actions={
        unknown ? (
          <Button size="sm" onClick={onReload}>
            {t('bulk.reload')}
          </Button>
        ) : undefined
      }
      {...close}
    >
      {t(unknown ? 'bulk.unknownBody' : 'bulk.failedBody')}
      {outcome.reference && (
        <>
          {' '}
          {t('bulk.reference')}: <code className="font-mono">{outcome.reference}</code>
        </>
      )}
    </Alert>
  );
}
