// Query của grid ↔ URL (WS-03, WS-11): chỉ tham số trong allowlist; giá trị mặc định không ghi ra URL.
import { defaultGridQuery, PAGE_SIZES, type GridQuery, type PageSize } from './types';

export interface UrlQuerySpec {
  /** Chỉ filter đã khai báo mới được đọc/ghi. */
  filterIds: readonly string[];
  /** Chỉ cột sortable mới được đọc/ghi. */
  sortIds: readonly string[];
}

const int = (v: string | null) => (v && /^\d{1,6}$/.test(v) ? Number(v) : null);

export function parseGridQuery(p: URLSearchParams, spec: UrlQuerySpec): GridQuery {
  const filters: Record<string, string> = {};
  for (const id of spec.filterIds) {
    const v = p.get(`f.${id}`);
    if (v) filters[id] = v;
  }
  const sort = (p.get('sort') ?? '')
    .split(',')
    .map((s) => s.split(':'))
    .filter(([id]) => id && spec.sortIds.includes(id))
    .map(([id, dir]) => ({ id: id!, desc: dir === 'desc' }));
  const size = int(p.get('size')) as PageSize | null;
  return {
    search: (p.get('q') ?? '').trim(),
    filters,
    sort,
    page: Math.max(1, int(p.get('page')) ?? 1),
    pageSize: size && PAGE_SIZES.includes(size) ? size : defaultGridQuery.pageSize,
  };
}

export function buildGridParams(q: GridQuery): URLSearchParams {
  const p = new URLSearchParams();
  if (q.search) p.set('q', q.search);
  for (const [id, v] of Object.entries(q.filters)) if (v) p.set(`f.${id}`, v);
  if (q.sort.length)
    p.set('sort', q.sort.map((s) => `${s.id}:${s.desc ? 'desc' : 'asc'}`).join(','));
  if (q.page > 1) p.set('page', String(q.page));
  if (q.pageSize !== defaultGridQuery.pageSize) p.set('size', String(q.pageSize));
  return p;
}

/** Dạng chuẩn để so sánh hai query (thứ tự khóa không ảnh hưởng). */
export const canonicalQuery = (q: GridQuery) => {
  const p = buildGridParams(q);
  p.sort();
  return p.toString();
};
