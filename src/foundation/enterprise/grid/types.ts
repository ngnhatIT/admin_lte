// Hợp đồng chung của DataGrid profile Standard (spec §4.1–§4.4). Hai nhóm làm song song đều bám file này;
// KHÔNG sửa — cần đổi thì ghi trong báo cáo cho agent chính.
import type { ReactNode } from 'react';

export type PageSize = 25 | 50 | 100; // DG-05
export const PAGE_SIZES: readonly PageSize[] = [25, 50, 100];

export interface SortSpec {
  id: string;
  desc: boolean;
}

/** DG-01: mọi thứ đi lên server; không sort/filter riêng trang hiện tại. */
export interface GridQuery {
  search: string;
  /** field → value (enum/text đơn giản ở profile Standard). */
  filters: Record<string, string>;
  sort: SortSpec[];
  /** Bắt đầu từ 1. */
  page: number;
  pageSize: PageSize;
}

export const defaultGridQuery: GridQuery = {
  search: '',
  filters: {},
  sort: [],
  page: 1,
  pageSize: 25,
};

export interface GridPage<Row> {
  rows: Row[];
  totalCount: number;
}

/** `signal` bị abort khi query đổi (DG-03). */
export type GridFetcher<Row> = (query: GridQuery, signal: AbortSignal) => Promise<GridPage<Row>>;

/** DG-10: text trái, số phải; null → "—" nhưng giá trị raw giữ null; mã là chuỗi; decimal là chuỗi. */
export type ColumnType =
  'text' | 'code' | 'number' | 'decimal' | 'date' | 'datetime' | 'enum' | 'boolean';

/** Hợp đồng cột (§4.3). */
export interface GridColumn<Row> {
  /** ID ổn định, dùng cho sort, preferences. */
  id: string;
  /** Đã dịch. */
  header: string;
  type: ColumnType;
  accessor: (row: Row) => unknown;
  /** U7: giá trị khi xuất CSV (vd. nhãn đã dịch của cột enum). Mặc định dùng `accessor`. */
  exportValue?: (row: Row) => unknown;
  /** Mặc định render theo `type` (null → "—"). */
  cell?: (row: Row) => ReactNode;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  /** Mặc định theo type: number/decimal → right, còn lại left. */
  align?: 'left' | 'right' | 'center';
  sortable?: boolean;
  /** DG-07: cột required không ẩn được. */
  required?: boolean;
  /** R-08: cột nghiệp vụ không dùng để đối chiếu thì ẩn mặc định. Mặc định true. */
  defaultVisible?: boolean;
}

/** DG-11/DG-12/DG-15. Selection theo rowId, giữ qua trang trong cùng một query. */
export interface SelectionApi {
  /** Tổng số đã chọn (qua mọi trang). */
  count: number;
  ids: ReadonlySet<string>;
  isSelected(id: string): boolean;
  toggle(id: string): void;
  /** Trạng thái header checkbox: chỉ tính các row của TRANG HIỆN TẠI. */
  pageState: 'none' | 'some' | 'all';
  togglePage(): void;
  clear(): void;
}

export type Density = 'compact' | 'standard' | 'comfortable'; // 32 / 44 / 56 px
