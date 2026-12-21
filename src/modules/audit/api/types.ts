// Hợp đồng API Audit (chỉ đọc) — giả định theo PC-31, chưa có openapi.yaml (D-03). Backend là nguồn tin cậy.
export const AUDIT_ACTIONS = [
  'sign-in',
  'sign-out',
  'create',
  'update',
  'delete',
  'lock',
  'submit',
  'approve',
  'reject',
  'cancel',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];
export const AUDIT_RESULTS = ['success', 'denied', 'failed'] as const;
export type AuditResult = (typeof AUDIT_RESULTS)[number];
export const AUDIT_RESOURCES = [
  'session',
  'users',
  'products',
  'roles',
  'settings',
  'purchaseOrders',
] as const;
export type AuditResource = (typeof AUDIT_RESOURCES)[number];

export interface AuditEvent {
  id: string;
  /** ISO có offset. */
  at: string;
  actor: string;
  action: AuditAction;
  resourceType: AuditResource;
  /** Mã nghiệp vụ của bản ghi (giữ số 0 đầu); null khi hành động không gắn bản ghi. */
  resourceRef: string | null;
  result: AuditResult;
  correlationId: string;
  /** Tóm tắt thay đổi cho hành động update; không chứa giá trị nhạy cảm. */
  change: { field: string; from: string; to: string } | null;
}

export interface AuditListQuery {
  search?: string;
  action?: AuditAction;
  result?: AuditResult;
  /** Lọc đúng bản ghi (tab Hoạt động của trang chi tiết). */
  resourceType?: AuditResource;
  resourceRef?: string;
  /** Khoảng ngày YYYY-MM-DD, tính cả hai đầu, theo múi giờ nghiệp vụ (D-11 chưa chốt). */
  from?: string;
  to?: string;
  /** "field:asc|desc". */
  sort?: string;
  page?: number;
  pageSize?: 25 | 50 | 100;
}

export interface AuditPage {
  rows: AuditEvent[];
  pageInfo: { page: number; pageSize: number; totalCount: number };
}
