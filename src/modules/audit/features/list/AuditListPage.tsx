// Nhật ký hoạt động (chỉ đọc, PC-31): ai làm gì, lúc nào, kết quả, mã tham chiếu. Dùng lại DataGrid.
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { DataGrid, type GridColumn, type GridFetcher } from '@/foundation/enterprise/grid';
import { StatusBadge } from '@/foundation/ui/display/StatusBadge';
import { auditService } from '../../api/audit.service';
import {
  AUDIT_ACTIONS,
  AUDIT_RESULTS,
  type AuditAction,
  type AuditEvent,
  type AuditResult,
} from '../../api/types';

const fetcher: GridFetcher<AuditEvent> = async (q, signal) => {
  const page = await auditService.list(
    {
      search: q.search,
      action: (q.filters.action as AuditAction | undefined) || undefined,
      result: (q.filters.result as AuditResult | undefined) || undefined,
      sort: q.sort.map((s) => `${s.id}:${s.desc ? 'desc' : 'asc'}`).join(',') || undefined,
      page: q.page,
      pageSize: q.pageSize,
    },
    signal,
  );
  return { rows: page.rows, totalCount: page.pageInfo.totalCount };
};

const RESULT_TONE = { success: 'success', denied: 'warning', failed: 'danger' } as const;

export default function AuditListPage() {
  const { t, i18n } = useTranslation('audit');
  // Giá trị mã (role, status) dịch theo ngôn ngữ; giá trị dữ liệu (phòng ban, số) giữ nguyên.
  const val = (v: string) => t(`value.${v}`, { defaultValue: v });

  const columns = useMemo<GridColumn<AuditEvent>[]>(
    () => [
      {
        id: 'at',
        header: t('columns.at'),
        type: 'datetime',
        accessor: (e) => e.at,
        sortable: true,
        required: true,
      },
      {
        id: 'actor',
        header: t('columns.actor'),
        type: 'text',
        accessor: (e) => e.actor,
        sortable: true,
        required: true,
        maxWidth: 200,
      },
      {
        id: 'action',
        header: t('columns.action'),
        type: 'enum',
        accessor: (e) => e.action,
        sortable: true,
        cell: (e) => t(`action.${e.action}`),
      },
      {
        id: 'resource',
        header: t('columns.resource'),
        type: 'text',
        accessor: (e) =>
          e.resourceRef
            ? `${t(`resource.${e.resourceType}`)} ${e.resourceRef}`
            : t(`resource.${e.resourceType}`),
        maxWidth: 260,
      },
      {
        id: 'change',
        header: t('columns.change'),
        type: 'text',
        accessor: (e) =>
          e.change
            ? `${t(`field.${e.change.field}`)}: ${val(e.change.from)} → ${val(e.change.to)}`
            : null,
        maxWidth: 320,
      },
      {
        id: 'result',
        header: t('columns.result'),
        type: 'enum',
        accessor: (e) => e.result,
        sortable: true,
        cell: (e) => (
          <StatusBadge tone={RESULT_TONE[e.result]}>{t(`result.${e.result}`)}</StatusBadge>
        ),
      },
      {
        id: 'correlationId',
        header: t('columns.correlationId'),
        type: 'code',
        accessor: (e) => e.correlationId,
        defaultVisible: false,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, i18n.language],
  );

  const filters = useMemo(
    () => [
      {
        id: 'action',
        label: t('grid.filterAction'),
        options: AUDIT_ACTIONS.map((a) => ({ value: a, label: t(`action.${a}`) })),
      },
      {
        id: 'result',
        label: t('grid.filterResult'),
        options: AUDIT_RESULTS.map((r) => ({ value: r, label: t(`result.${r}`) })),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, i18n.language],
  );

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-text text-xl font-semibold">{t('title')}</h1>
      <DataGrid<AuditEvent>
        gridId="audit"
        caption={t('grid.caption')}
        urlSync
        columns={columns}
        fetcher={fetcher}
        getRowId={(e) => e.id}
        getRowLabel={(e) => `${e.actor} ${t(`action.${e.action}`)}`}
        filters={filters}
      />
    </div>
  );
}
