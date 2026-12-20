// Trạng thái query + dữ liệu server-side của grid Standard (DG-01, DG-03, DG-04, DG-06, DG-11, DG-12).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  defaultGridQuery,
  type GridFetcher,
  type GridPage,
  type GridQuery,
  type SelectionApi,
} from './types';

export interface UseGridDataOptions<Row> {
  fetcher: GridFetcher<Row>;
  /** rowId ổn định từ backend; không dùng index (spec §4.2). */
  getRowId: (row: Row) => string;
  /** DG-11: chỉ row eligible mới được chọn bằng header checkbox. */
  isSelectable?: (row: Row) => boolean;
  initialQuery?: Partial<GridQuery>;
  /** DG-04: 300ms. */
  debounceMs?: number;
}

type Settled<Row> = { key: string; error?: unknown; data?: GridPage<Row> };

/** Phạm vi của selection (DG-12): đổi search/filter/sort thì selection không còn hiệu lực. */
const scopeOf = (q: GridQuery) => JSON.stringify([q.search, q.filters, q.sort]);

export function useGridData<Row>({
  fetcher,
  getRowId,
  isSelectable,
  initialQuery,
  debounceMs = 300,
}: UseGridDataOptions<Row>) {
  const [query, setQuery] = useState<GridQuery>({ ...defaultGridQuery, ...initialQuery });
  const [searchText, setSearchText] = useState(query.search);
  const [composing, setComposing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [settled, setSettled] = useState<Settled<Row> | null>(null);
  const [lastData, setLastData] = useState<GridPage<Row> | null>(null);
  // `epoch` tăng mỗi khi phạm vi (search/filter/sort) đổi; selection của epoch cũ vô hiệu vĩnh viễn,
  // kể cả khi người dùng quay lại đúng query cũ (không âm thầm khôi phục phạm vi bulk — DG-12).
  const [epoch, setEpoch] = useState(0);
  const [sel, setSel] = useState<{ epoch: number; ids: ReadonlySet<string> }>({
    epoch: 0,
    ids: new Set(),
  });
  const queryRef = useRef(query);
  useEffect(() => {
    queryRef.current = query;
  });

  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  /** Áp query từ bên ngoài (deep link, WS-03): selection luôn bị xóa. */
  const replaceQuery = useCallback((q: GridQuery) => {
    setEpoch((e) => e + 1);
    setQuery(q);
    setSearchText(q.search);
  }, []);

  const update = useCallback((patch: Partial<GridQuery>) => {
    // DG-03: đổi bất kỳ thứ gì ngoài page thì về trang đầu.
    const resets =
      'search' in patch || 'filters' in patch || 'sort' in patch || 'pageSize' in patch;
    const cur = queryRef.current;
    if (scopeOf({ ...cur, ...patch }) !== scopeOf(cur)) setEpoch((e) => e + 1);
    setQuery((q) => ({ ...q, ...(resets ? { page: 1 } : null), ...patch }));
  }, []);

  // DG-04: debounce, và không kích hoạt trong lúc IME composition (chờ compositionend).
  useEffect(() => {
    if (composing || searchText.trim() === query.search) return;
    const t = setTimeout(() => update({ search: searchText.trim() }), debounceMs);
    return () => clearTimeout(t);
  }, [searchText, composing, query.search, debounceMs, update]);

  // DG-03: abort + generation check; response cũ không bao giờ ghi đè context mới (AC-04).
  const key = `${reloadKey}|${JSON.stringify(query)}`;
  useEffect(() => {
    const ac = new AbortController();
    fetcherRef.current(query, ac.signal).then(
      (data) => {
        if (ac.signal.aborted) return;
        // DG-06: trang hiện tại không còn hợp lệ (vd. sau khi xóa) → lùi về trang cuối và refetch.
        const pages = Math.max(1, Math.ceil(data.totalCount / query.pageSize));
        if (query.page > pages) {
          setQuery((q) => (q.page > pages ? { ...q, page: pages } : q));
          return;
        }
        setLastData(data);
        setSettled({ key, data });
      },
      (error: unknown) => {
        if (!ac.signal.aborted) setSettled({ key, error });
      },
    );
    return () => ac.abort();
    // `key` đã bao gồm query và reloadKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const current = settled?.key === key ? settled : null;
  const loading = current === null;
  // U2: truy vấn mới lỗi thì không giữ dòng của truy vấn cũ (không chọn/xuất/thao tác hàng loạt trên dữ liệu cũ).
  const errored = current?.error != null;
  const rows = useMemo(() => (errored ? [] : (lastData?.rows ?? [])), [lastData, errored]);
  const ids = sel.epoch === epoch && !errored ? sel.ids : EMPTY_IDS;

  const pageIds = useMemo(
    () => rows.filter((r) => !isSelectable || isSelectable(r)).map(getRowId),
    [rows, isSelectable, getRowId],
  );
  const selectedOnPage = pageIds.filter((id) => ids.has(id)).length;

  const selection: SelectionApi = {
    count: ids.size,
    ids,
    isSelected: (id) => ids.has(id),
    toggle: (id) => {
      const next = new Set(ids);
      if (!next.delete(id)) next.add(id);
      setSel({ epoch, ids: next });
    },
    pageState: selectedOnPage === 0 ? 'none' : selectedOnPage === pageIds.length ? 'all' : 'some',
    togglePage: () => {
      const next = new Set(ids);
      const all = pageIds.length > 0 && selectedOnPage === pageIds.length;
      for (const id of pageIds) {
        if (all) next.delete(id);
        else next.add(id);
      }
      setSel({ epoch, ids: next });
    },
    clear: () => setSel({ epoch, ids: new Set() }),
  };

  return {
    query,
    rows,
    totalCount: errored ? 0 : (lastData?.totalCount ?? 0),
    /** Chưa có dữ liệu nào (lần tải đầu). */
    initialLoading: loading && lastData === null,
    loading,
    error: current?.error ?? null,
    hasQuery: query.search !== '' || Object.values(query.filters).some((v) => v !== ''),
    selection,
    replaceQuery,
    reload: () => setReloadKey((k) => k + 1),
    setSort: (sort: GridQuery['sort']) => update({ sort }),
    setPage: (page: number) => update({ page }),
    setPageSize: (pageSize: GridQuery['pageSize']) => update({ pageSize }),
    setFilter: (id: string, value: string) => {
      const filters = { ...query.filters };
      if (value) filters[id] = value;
      else delete filters[id];
      update({ filters });
    },
    clearFilters: () => {
      setSearchText('');
      update({ search: '', filters: {} });
    },
    searchInput: {
      value: searchText,
      onChange: (v: string) => setSearchText(v),
      onCompositionStart: () => setComposing(true),
      onCompositionEnd: () => setComposing(false),
    },
  };
}

const EMPTY_IDS: ReadonlySet<string> = new Set();
