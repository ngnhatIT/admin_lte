// Hợp đồng API Users — giả định theo spec §4.2, §5.6, §6.4 (chưa có openapi.yaml, D-03).
// Decimal luôn là chuỗi; mã định danh luôn là chuỗi (giữ số 0 đầu); null giữ nguyên null (DG-10).
/** Vai trò hệ thống, luôn tồn tại. */
export const USER_ROLES = ['administrator', 'manager', 'operator', 'viewer'] as const;
/** Vai trò hệ thống (USER_ROLES) hoặc vai trò tự tạo (id do backend cấp). */
export type UserRole = string;
export type UserStatus = 'active' | 'locked';

export interface User {
  id: string;
  /** Mã nghiệp vụ, chuỗi chữ số, có thể bắt đầu bằng 0. */
  code: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  department: string | null;
  /** Decimal dạng chuỗi, ví dụ "128.450". */
  creditLimit: string | null;
  /** Date-only ISO (yyyy-mm-dd), không đổi timezone. */
  birthDate: string | null;
  createdAt: string;
  updatedAt: string;
  /** Dùng cho If-Match / ETag; không hiển thị. */
  version: string;
}

export type UserInput = Omit<User, 'id' | 'createdAt' | 'updatedAt' | 'version'>;

export interface UserListQuery {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  /** "field:asc|desc", nối nhiều bằng dấu phẩy. Backend thêm tie-breaker theo id. */
  sort?: string;
  page?: number;
  pageSize?: 25 | 50 | 100;
}

export interface Page<T> {
  rows: T[];
  pageInfo: { page: number; pageSize: number; totalCount: number };
}

/** DG-14: thao tác hàng loạt trả kết quả theo từng bản ghi (chính sách partial). */
export type BulkAction = 'lock' | 'delete';
export interface BulkItemResult {
  id: string;
  /** Mã + tên để hiển thị; không có khi bản ghi không còn. */
  label?: string;
  ok: boolean;
  /** Khi !ok: lý do máy đọc được; UI dịch ra câu cho người dùng. */
  code?: 'NOT_FOUND' | 'ALREADY_LOCKED' | 'LAST_ADMIN' | 'SELF_PROTECT';
}
export interface BulkResult {
  results: BulkItemResult[];
}
