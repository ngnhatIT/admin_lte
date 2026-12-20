// Hợp đồng API Roles — giả định, chưa có openapi.yaml (D-03). Quyền dạng `resource.action` (PC-09).
export interface RoleSummary {
  id: string;
  /** Vai trò hệ thống: tên theo bản dịch của id; vai trò tự tạo: tên do người dùng đặt. */
  name: string;
  system: boolean;
  permissions: string[];
}

export interface RoleMatrix {
  /** Toàn bộ quyền đã biết, theo thứ tự hiển thị. */
  permissions: string[];
  roles: RoleSummary[];
}

export interface Role extends RoleSummary {
  description: string | null;
  /** Số người dùng đang giữ vai trò này; > 0 thì không xóa được. */
  userCount: number;
  createdAt: string;
  updatedAt: string;
  /** Dùng cho If-Match / ETag; không hiển thị (U1). */
  version: string;
}

export interface RoleInput {
  name: string;
  description: string | null;
  permissions: string[];
}

export interface RoleDetail {
  role: Role;
  /** Danh mục quyền để dựng bộ chọn (cùng thứ tự ma trận). */
  catalog: string[];
}

/** Quyền không phải `read` của một resource chỉ có nghĩa khi có `<resource>.read` (giả định mock). */
export const readOf = (permission: string): string => `${permission.split('.')[0]}.read`;
