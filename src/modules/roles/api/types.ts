// Hợp đồng API Roles (chỉ đọc) — giả định, chưa có openapi.yaml (D-03). Quyền dạng `resource.action` (PC-09).
export interface RoleMatrix {
  /** Toàn bộ quyền đã biết, theo thứ tự hiển thị. */
  permissions: string[];
  roles: { id: string; permissions: string[] }[];
}
