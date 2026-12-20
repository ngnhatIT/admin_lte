// DG-08: preference của grid có version; bỏ column ID không còn tồn tại; có reset.
import { gridStorageKey } from './storageScope';
import type { Density } from './types';

const VERSION = 1;
const key = (gridId: string) => gridStorageKey(gridId);
const DENSITIES: readonly Density[] = ['compact', 'standard', 'comfortable'];

export interface GridPrefs {
  /** Column ID đang ẩn. */
  hidden: string[];
  /** null = theo mặc định toàn cục trong Settings. */
  density: Density | null;
}

export const defaultGridPrefs = (defaultHidden: string[]): GridPrefs => ({
  hidden: defaultHidden,
  density: null,
});

/**
 * `known` = cột đang tồn tại, `required` = cột không được ẩn (DG-07).
 * Không đọc được hoặc sai version → mặc định.
 */
export function readGridPrefs(
  gridId: string,
  known: readonly string[],
  required: readonly string[],
  defaultHidden: string[],
): GridPrefs {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key(gridId)) ?? 'null');
    if (raw && typeof raw === 'object' && (raw as { v?: unknown }).v === VERSION) {
      const r = raw as { hidden?: unknown; density?: unknown };
      const hidden = Array.isArray(r.hidden)
        ? r.hidden.filter(
            (id): id is string =>
              typeof id === 'string' && known.includes(id) && !required.includes(id),
          )
        : defaultHidden;
      const density = DENSITIES.includes(r.density as Density) ? (r.density as Density) : null;
      return { hidden, density };
    }
  } catch {
    // dữ liệu hỏng hoặc storage bị chặn: dùng mặc định
  }
  return defaultGridPrefs(defaultHidden);
}

export function writeGridPrefs(gridId: string, p: GridPrefs): void {
  try {
    localStorage.setItem(key(gridId), JSON.stringify({ v: VERSION, ...p }));
  } catch {
    // storage bị chặn: chỉ có hiệu lực trong phiên
  }
}

export function resetGridPrefs(gridId: string): void {
  try {
    localStorage.removeItem(key(gridId));
  } catch {
    // như trên
  }
}
