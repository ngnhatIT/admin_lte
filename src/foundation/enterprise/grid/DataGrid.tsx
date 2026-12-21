// DataGrid profile Standard (spec §4): server-side search/filter/sort/phân trang, selection theo rowId qua trang,
// bulk bar, ẩn cột, density, sticky header. Native table semantics (DG-22).
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Columns3,
  Download,
  ChevronsUpDown,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../ui/action/Button';
import { downloadCsv, toCsv } from './csv';
import { ViewsMenu } from './ViewsMenu';
import { readViews, upsertView, writeViews, type SavedView } from './views';
import { IconButton } from '../../ui/action/IconButton';
import { Checkbox } from '../../ui/input/Checkbox';
import { Input } from '../../ui/input/Input';
import { Select } from '../../ui/input/Select';
import { fieldControlClasses } from '../../ui/input/controlStyles';
import { cardCls } from '../../ui/display/cardStyles';
import { EmptyState } from '../../ui/display/EmptyState';
import { Skeleton } from '../../ui/display/Skeleton';
import { useDelayedVisible } from '../../ui/display/useDelayedVisible';
import { ErrorState } from '../../ui/feedback/ErrorState';
import { isApiError } from '../../platform/api';
import { EMPTY, useFormat } from '../../platform/i18n';
import { useHotkey } from '../../platform/hotkeys';
import { readPreferences } from '../../platform/preferences';
import { readGridPrefs, resetGridPrefs, writeGridPrefs, type GridPrefs } from './prefs';
import {
  PAGE_SIZES,
  type Density,
  type GridColumn,
  type GridFetcher,
  type PageSize,
} from './types';
import { useGridData } from './useGridData';
import { GridUrlSync } from './GridUrlSync';
import { useTabActive } from '../../shell';
import { parseGridQuery } from './urlQuery';
import type { SelectionApi } from './types';

export type GridFilter =
  | { id: string; label: string; options: { value: string; label: string }[] }
  /** Ô ngày (YYYY-MM-DD); khoảng thời gian là hai filter "từ" và "đến". */
  | { id: string; label: string; type: 'date' };

export interface DataGridProps<Row> {
  /** Định danh ổn định, dùng làm khóa preferences. */
  gridId: string;
  columns: GridColumn<Row>[];
  fetcher: GridFetcher<Row>;
  getRowId: (row: Row) => string;
  /** Nhãn đọc được của row cho screen reader khi chọn (vd. tên). */
  getRowLabel: (row: Row) => string;
  isSelectable?: (row: Row) => boolean;
  filters?: GridFilter[];
  /** Có thì bật cột checkbox; render nội dung bulk bar (nút thao tác). DG-14: xác nhận do nơi gọi làm. */
  bulkActions?: (selection: SelectionApi) => ReactNode;
  /** Nút phía phải thanh công cụ (vd. "Thêm mới"). */
  toolbarActions?: ReactNode;
  /** Tăng giá trị này để tải lại (vd. sau khi xóa) — DG-06. */
  reloadSignal?: number;
  /** WS-03: đồng bộ search/filter/sort/page với URL (chỉ tham số allowlist). Cần data router. */
  urlSync?: boolean;
  /** DG-17: có thì hiện nút xuất CSV của trang hiện tại (cột đang hiển thị). Nơi gọi chỉ truyền khi có quyền. */
  /** DG-08: bật menu Chế độ xem (lưu cột ẩn, filter, sort). */
  savedViews?: boolean;
  exportAs?: { filename: string; watermark?: string };
  /** §2.2.2: câu rỗng riêng của màn ("Chưa có người dùng nào."). Không truyền thì dùng câu chung. */
  emptyTitle?: string;
  /** Lời mời hành động khi chưa có dữ liệu (vd. nút Thêm). Nơi gọi chỉ truyền khi có quyền. */
  emptyAction?: ReactNode;
  /** Nhãn truy cập cho bảng. */
  caption: string;
}

const ROW_H: Record<Density, string> = { compact: 'h-8', standard: 'h-11', comfortable: 'h-14' };
const SKELETON_ROWS = 8;

const alignOf = (c: GridColumn<unknown>) =>
  c.align ?? (c.type === 'number' || c.type === 'decimal' ? 'right' : 'left');

export function DataGrid<Row>({
  gridId,
  columns,
  fetcher,
  getRowId,
  getRowLabel,
  isSelectable,
  filters = [],
  bulkActions,
  toolbarActions,
  reloadSignal = 0,
  urlSync = false,
  exportAs,
  savedViews = false,
  emptyTitle,
  emptyAction,
  caption,
}: DataGridProps<Row>) {
  const { t } = useTranslation('grid');
  const fmt = useFormat();
  const urlSpec = {
    filterIds: filters.map((f) => f.id),
    sortIds: columns.filter((c) => c.sortable).map((c) => c.id),
  };
  const grid = useGridData<Row>({
    fetcher,
    getRowId,
    isSelectable,
    initialQuery: urlSync
      ? parseGridQuery(new URLSearchParams(window.location.search), urlSpec)
      : undefined,
  });
  const { query, selection } = grid;

  // Tab được giữ mounted khi ẩn (WS-10): quay lại tab thì tải lại để không hiển thị dữ liệu cũ.
  const tabActive = useTabActive();
  const [wasActive, setWasActive] = useState(tabActive);
  if (tabActive !== wasActive) {
    setWasActive(tabActive);
    if (tabActive) grid.reload();
  }

  // Tải lại theo tín hiệu ngoài (DG-06), bỏ qua lần đầu.
  const { reload } = grid;
  const firstSignal = useRef(reloadSignal);
  useEffect(() => {
    if (reloadSignal !== firstSignal.current) {
      firstSignal.current = reloadSignal;
      reload();
    }
  }, [reloadSignal, reload]);

  const ids = columns.map((c) => c.id);
  const required = columns.filter((c) => c.required).map((c) => c.id);
  const defaultHidden = columns.filter((c) => c.defaultVisible === false).map((c) => c.id);
  const [prefs, setPrefs] = useState<GridPrefs>(() =>
    readGridPrefs(gridId, ids, required, defaultHidden),
  );
  const savePrefs = (next: GridPrefs) => {
    setPrefs(next);
    writeGridPrefs(gridId, next);
  };
  const schema = {
    columns: ids,
    required,
    filters: filters.map((f) => f.id),
    sortable: urlSpec.sortIds,
  };
  const [views, setViews] = useState<SavedView[]>(() =>
    savedViews ? readViews(gridId, schema) : [],
  );
  const commitViews = (next: SavedView[]) => {
    setViews(next);
    writeViews(gridId, next);
  };
  const density = prefs.density ?? readPreferences().density;
  const visible = useMemo(
    () => columns.filter((c) => c.required || !prefs.hidden.includes(c.id)),
    [columns, prefs.hidden],
  );

  const skeletonVisible = useDelayedVisible(grid.loading);
  const showSkeleton = grid.initialLoading && skeletonVisible;
  const selectable = Boolean(bulkActions);
  const colCount = visible.length + (selectable ? 1 : 0);
  const pages = Math.max(1, Math.ceil(grid.totalCount / query.pageSize));
  const from = grid.totalCount === 0 ? 0 : (query.page - 1) * query.pageSize + 1;
  const to = Math.min(grid.totalCount, query.page * query.pageSize);
  const sortOf = (id: string) => query.sort.find((s) => s.id === id);

  const cycleSort = (id: string) => {
    const s = sortOf(id);
    // Standard: một cột sort (multi-sort là P1). Chu kỳ: tăng → giảm → không.
    grid.setSort(!s ? [{ id, desc: false }] : !s.desc ? [{ id, desc: true }] : []);
  };

  const renderCell = (c: GridColumn<Row>, row: Row): ReactNode => {
    if (c.cell) return c.cell(row);
    const v = c.accessor(row);
    if (v === null || v === undefined || v === '') return EMPTY;
    switch (c.type) {
      case 'boolean':
        return v ? t('yes') : t('no');
      case 'number':
        return fmt.number(v as number | string);
      case 'date':
        return fmt.date(String(v));
      case 'datetime':
        return fmt.dateTime(String(v));
      default:
        // code/decimal/text/enum: chuỗi nguyên văn (giữ số 0 đầu, decimal chính xác — DG-10)
        return String(v);
    }
  };

  // §2.2.4: `/` đưa focus vào ô search của trang list đang hiển thị (tab ẩn không nhận).
  const searchRef = useRef<HTMLInputElement>(null);
  useHotkey(
    '/',
    () => {
      searchRef.current?.focus();
      return true;
    },
    { when: () => !!searchRef.current?.offsetParent },
  );

  const noRows = !grid.initialLoading && !grid.error && grid.rows.length === 0 && !grid.loading;
  const forbidden = isApiError(grid.error) && grid.error.category === 'forbidden';

  return (
    <section className={`${cardCls} flex w-full min-w-0 flex-col gap-3 p-4`}>
      {urlSync && <GridUrlSync query={query} replaceQuery={grid.replaceQuery} spec={urlSpec} />}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1 sm:max-w-sm">
          <label htmlFor={`${gridId}-search`} className="sr-only">
            {t('search')}
          </label>
          <input
            ref={searchRef}
            id={`${gridId}-search`}
            type="search"
            autoComplete="off"
            placeholder={t('searchPlaceholder')}
            value={grid.searchInput.value}
            onChange={(e) => grid.searchInput.onChange(e.target.value)}
            onCompositionStart={grid.searchInput.onCompositionStart}
            onCompositionEnd={grid.searchInput.onCompositionEnd}
            className={clsx(fieldControlClasses(false), 'h-8')}
          />
        </div>
        {filters.map((f) =>
          'type' in f ? (
            <Input
              key={f.id}
              type="date"
              label={f.label}
              className="w-40"
              value={query.filters[f.id] ?? ''}
              onChange={(e) => grid.setFilter(f.id, e.target.value)}
            />
          ) : (
            <Select
              key={f.id}
              label={f.label}
              className="w-44"
              value={query.filters[f.id] || ALL}
              onValueChange={(v) => grid.setFilter(f.id, v === ALL ? '' : v)}
              options={[{ value: ALL, label: t('filterAll') }, ...f.options]}
            />
          ),
        )}
        <Select
          label={t('density')}
          className="w-36"
          value={density}
          onValueChange={(v) => savePrefs({ ...prefs, density: v as Density })}
          options={(['compact', 'standard', 'comfortable'] as const).map((d) => ({
            value: d,
            label: t(`densityOption.${d}`),
          }))}
        />
        <ColumnsMenu
          columns={columns}
          hidden={prefs.hidden}
          onChange={(hidden) => savePrefs({ ...prefs, hidden })}
          onReset={() => {
            resetGridPrefs(gridId);
            setPrefs({ hidden: defaultHidden, density: null });
          }}
        />
        {savedViews && (
          <ViewsMenu
            views={views}
            onApply={(v) => {
              savePrefs({ ...prefs, hidden: v.hidden });
              grid.replaceQuery({ ...query, filters: v.filters, sort: v.sort, page: 1 });
            }}
            onSave={(name) => {
              const next = upsertView(views, {
                name,
                hidden: prefs.hidden,
                filters: query.filters,
                sort: query.sort,
              });
              if (next) commitViews(next);
              return !!next;
            }}
            onDelete={(name) => commitViews(views.filter((v) => v.name !== name))}
          />
        )}
        {exportAs && (
          <Button
            disabled={grid.rows.length === 0}
            onClick={() =>
              downloadCsv(exportAs.filename, toCsv(grid.rows, visible, exportAs.watermark))
            }
            leadingIcon={<Download aria-hidden className="size-4" />}
          >
            {t('export')}
          </Button>
        )}
        {toolbarActions && <div className="ml-auto flex items-center gap-2">{toolbarActions}</div>}
      </div>

      {selectable && selection.count > 0 && (
        <div
          role="region"
          aria-label={t('bulkBar')}
          className="bg-row-selected border-row-selected-indicator flex flex-wrap items-center gap-3 rounded-md border px-3 py-2"
        >
          <span aria-live="polite" className="text-text text-sm font-medium">
            {t('selected', { count: selection.count })}
          </span>
          <Button size="sm" onClick={selection.clear}>
            {t('clearSelection')}
          </Button>
          <div className="flex items-center gap-2">{bulkActions?.(selection)}</div>
        </div>
      )}

      <div className="border-border bg-surface w-full overflow-hidden rounded-md border">
        <div
          className="max-h-[calc(100dvh-22rem)] min-h-64 w-full overflow-auto"
          tabIndex={0}
          aria-label={caption}
          role="region"
        >
          <table
            aria-busy={grid.loading}
            aria-rowcount={grid.totalCount + 1}
            className="w-full border-collapse text-sm"
          >
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr aria-rowindex={1}>
                {selectable && (
                  <th
                    scope="col"
                    className="bg-surface-muted border-border sticky top-0 z-10 h-10 w-10 border-b px-3"
                  >
                    <Checkbox
                      label={<span className="sr-only">{t('selectAllPage')}</span>}
                      checked={
                        selection.pageState === 'some'
                          ? 'indeterminate'
                          : selection.pageState === 'all'
                      }
                      onCheckedChange={selection.togglePage}
                      disabled={grid.rows.length === 0}
                    />
                  </th>
                )}
                {visible.map((c) => {
                  const s = sortOf(c.id);
                  const a = alignOf(c as GridColumn<unknown>);
                  return (
                    <th
                      key={c.id}
                      scope="col"
                      aria-sort={
                        s ? (s.desc ? 'descending' : 'ascending') : c.sortable ? 'none' : undefined
                      }
                      style={{ width: c.width, minWidth: c.minWidth, maxWidth: c.maxWidth }}
                      className={clsx(
                        'bg-surface-muted border-border text-text sticky top-0 z-10 h-10 border-b px-3 font-medium whitespace-nowrap',
                        a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : 'text-left',
                      )}
                    >
                      {c.sortable ? (
                        <button
                          type="button"
                          onClick={() => cycleSort(c.id)}
                          title={t('sortBy', { column: c.header })}
                          className={clsx(
                            'hover:text-primary-text inline-flex items-center gap-1 rounded-sm font-medium',
                            a === 'right' && 'flex-row-reverse',
                          )}
                        >
                          {c.header}
                          {s ? (
                            s.desc ? (
                              <ArrowDown aria-hidden className="size-4" />
                            ) : (
                              <ArrowUp aria-hidden className="size-4" />
                            )
                          ) : (
                            <ChevronsUpDown aria-hidden className="text-text-secondary size-4" />
                          )}
                        </button>
                      ) : (
                        c.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className={clsx(grid.loading && !grid.initialLoading && 'opacity-60')}>
              {showSkeleton &&
                Array.from({ length: SKELETON_ROWS }, (_, i) => (
                  <tr key={i} className={clsx(ROW_H[density], 'border-border border-b')}>
                    <td colSpan={colCount} className="px-3">
                      <Skeleton className="h-4 w-full" />
                    </td>
                  </tr>
                ))}
              {!showSkeleton &&
                grid.rows.map((row, ri) => {
                  const id = getRowId(row);
                  const checked = selection.isSelected(id);
                  const can = !isSelectable || isSelectable(row);
                  return (
                    <tr
                      key={id}
                      aria-rowindex={(query.page - 1) * query.pageSize + ri + 2}
                      aria-selected={selectable ? checked : undefined}
                      className={clsx(
                        ROW_H[density],
                        'border-border border-b last:border-b-0',
                        checked
                          ? 'bg-row-selected shadow-[inset_2px_0_0_var(--row-selected-indicator)]'
                          : 'hover:bg-row-hover',
                      )}
                    >
                      {selectable && (
                        <td className="w-10 px-3">
                          <Checkbox
                            label={
                              <span className="sr-only">
                                {t('selectRow', { label: getRowLabel(row) })}
                              </span>
                            }
                            checked={checked}
                            disabled={!can}
                            onCheckedChange={() => selection.toggle(id)}
                          />
                        </td>
                      )}
                      {visible.map((c) => {
                        const a = alignOf(c as GridColumn<unknown>);
                        const raw = c.cell ? undefined : c.accessor(row);
                        return (
                          <td
                            key={c.id}
                            // UX-07: ô bị cắt chữ vẫn đọc được đủ nội dung.
                            title={typeof raw === 'string' && raw ? raw : undefined}
                            style={{ maxWidth: c.maxWidth }}
                            className={clsx(
                              'text-text px-3',
                              a === 'right'
                                ? 'text-right tabular-nums'
                                : a === 'center'
                                  ? 'text-center'
                                  : 'text-left',
                              c.type === 'code' && 'font-mono text-text-secondary text-xs',
                              'truncate',
                            )}
                          >
                            {renderCell(c, row)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
            </tbody>
          </table>
          {grid.initialLoading && !showSkeleton && (
            <p role="status" className="sr-only">
              {t('loading')}
            </p>
          )}
          {noRows && (
            <EmptyState
              variant={grid.hasQuery ? 'no-results' : 'empty'}
              title={grid.hasQuery ? t('noResults') : (emptyTitle ?? t('empty'))}
              description={grid.hasQuery ? t('noResultsHint') : undefined}
              action={
                grid.hasQuery ? (
                  <Button onClick={grid.clearFilters}>{t('clearFilters')}</Button>
                ) : (
                  emptyAction
                )
              }
            />
          )}
          {grid.error != null && (
            <ErrorState
              variant={forbidden ? 'forbidden' : 'error'}
              title={forbidden ? t('forbidden') : t('error')}
              description={forbidden ? undefined : t('errorHint')}
              reference={isApiError(grid.error) ? grid.error.correlationId : undefined}
              referenceLabel={t('reference')}
              actions={!forbidden && <Button onClick={grid.reload}>{t('retry')}</Button>}
            />
          )}
        </div>
      </div>

      {grid.error == null && (
        <nav
          aria-label={t('pagination')}
          className="flex flex-wrap items-end justify-between gap-3"
        >
          <p className="text-text-secondary py-1.5 text-sm" aria-live="polite">
            {t('range', { from, to, total: grid.totalCount })}
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <Select
              label={t('pageSize')}
              className="w-40"
              value={String(query.pageSize)}
              onValueChange={(v) => grid.setPageSize(Number(v) as PageSize)}
              options={PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) }))}
            />
            <div className="flex items-center gap-1">
              <IconButton
                label={t('first')}
                icon={<ChevronsLeft aria-hidden className="size-4" />}
                aria-disabled={query.page <= 1 || undefined}
                onClick={() => !(query.page <= 1) && grid.setPage(1)}
              />
              <IconButton
                label={t('prev')}
                icon={<ChevronLeft aria-hidden className="size-4" />}
                aria-disabled={query.page <= 1 || undefined}
                onClick={() => !(query.page <= 1) && grid.setPage(query.page - 1)}
              />
              <span className="text-text px-2 text-sm leading-8">
                {t('pageOf', { page: query.page, pages })}
              </span>
              <IconButton
                label={t('next')}
                icon={<ChevronRight aria-hidden className="size-4" />}
                aria-disabled={query.page >= pages || undefined}
                onClick={() => !(query.page >= pages) && grid.setPage(query.page + 1)}
              />
              <IconButton
                label={t('last')}
                icon={<ChevronsRight aria-hidden className="size-4" />}
                aria-disabled={query.page >= pages || undefined}
                onClick={() => !(query.page >= pages) && grid.setPage(pages)}
              />
            </div>
          </div>
        </nav>
      )}
    </section>
  );
}

const ALL = '__all';

function ColumnsMenu<Row>({
  columns,
  hidden,
  onChange,
  onReset,
}: {
  columns: GridColumn<Row>[];
  hidden: string[];
  onChange: (hidden: string[]) => void;
  onReset: () => void;
}) {
  const { t } = useTranslation('grid');
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      // Focus rời khỏi menu (Tab ra ngoài) thì đóng; panel có tabIndex=-1 để bấm vào vùng trống không bị coi là rời.
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <Button
        ref={button}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        leadingIcon={<Columns3 aria-hidden className="size-4" />}
        onClick={() => setOpen((o) => !o)}
      >
        {t('columns')}
      </Button>
      {open && (
        <div
          id={panelId}
          role="group"
          aria-label={t('columns')}
          tabIndex={-1}
          className="bg-surface border-border absolute right-0 z-20 mt-1 flex max-h-80 w-64 flex-col gap-2 overflow-y-auto rounded-lg border p-3 shadow-md max-sm:fixed max-sm:inset-x-4 max-sm:w-auto"
        >
          {columns.map((c) => (
            <Checkbox
              key={c.id}
              label={c.header}
              helper={c.required ? t('columnRequired') : undefined}
              checked={c.required || !hidden.includes(c.id)}
              disabled={c.required}
              onCheckedChange={(on) =>
                onChange(on ? hidden.filter((h) => h !== c.id) : [...hidden, c.id])
              }
            />
          ))}
          <Button size="sm" onClick={onReset}>
            {t('columnsReset')}
          </Button>
        </div>
      )}
    </div>
  );
}
