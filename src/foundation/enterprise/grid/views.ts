// DG-08, AC-22: chế độ xem đã lưu (cột ẩn + filter + sort). Không lưu search (có thể chứa dữ liệu nhạy cảm, SEC-01).
import { gridStorageKey } from './storageScope';
import type { SortSpec } from './types';

const VERSION = 1;
export const MAX_VIEWS = 10;
export const MAX_NAME = 40;
const key = (gridId: string) => gridStorageKey(gridId, '.views');

export interface SavedView {
  name: string;
  hidden: string[];
  filters: Record<string, string>;
  sort: SortSpec[];
}

/** Trường nào tham chiếu ID không còn tồn tại thì bị bỏ, phần còn lại vẫn dùng được. */
export interface ViewSchema {
  columns: readonly string[];
  required: readonly string[];
  filters: readonly string[];
  sortable: readonly string[];
}

const isStr = (x: unknown): x is string => typeof x === 'string';

export function readViews(gridId: string, s: ViewSchema): SavedView[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key(gridId)) ?? 'null');
    if (!raw || (raw as { v?: unknown }).v !== VERSION) return [];
    const list = (raw as { views?: unknown }).views;
    if (!Array.isArray(list)) return [];
    return list.flatMap((r: Record<string, unknown>) => {
      if (!r || !isStr(r.name) || !r.name) return [];
      const hidden = Array.isArray(r.hidden)
        ? r.hidden.filter(
            (id): id is string => isStr(id) && s.columns.includes(id) && !s.required.includes(id),
          )
        : [];
      const filters = Object.fromEntries(
        Object.entries((r.filters as object) ?? {}).filter(
          ([k, v]) => s.filters.includes(k) && isStr(v) && v !== '',
        ),
      );
      const sort = Array.isArray(r.sort)
        ? (r.sort as SortSpec[]).filter(
            (x) => x && isStr(x.id) && s.sortable.includes(x.id) && typeof x.desc === 'boolean',
          )
        : [];
      return [{ name: r.name.slice(0, MAX_NAME), hidden, filters, sort }];
    });
  } catch {
    return [];
  }
}

export function writeViews(gridId: string, views: SavedView[]): void {
  try {
    localStorage.setItem(key(gridId), JSON.stringify({ v: VERSION, views }));
  } catch {
    // storage bị chặn: chỉ có hiệu lực trong phiên
  }
}

/** Cùng tên thì ghi đè; trả null khi tên rỗng hoặc đã đủ MAX_VIEWS. */
export function upsertView(views: SavedView[], v: SavedView): SavedView[] | null {
  const name = v.name.trim().slice(0, MAX_NAME);
  if (!name) return null;
  const rest = views.filter((x) => x.name !== name);
  if (rest.length >= MAX_VIEWS) return null;
  return [...rest, { ...v, name }];
}
