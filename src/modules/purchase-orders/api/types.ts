// Hợp đồng Đơn mua hàng theo quy tắc PO-R01…R12 (docs/superpowers/plans/2026-12-20-eaf-v2-step-38.md).
import type { TaxRate } from './money';

export const PO_STATUSES = ['draft', 'submitted', 'approved', 'rejected', 'cancelled'] as const;
export type PurchaseOrderStatus = (typeof PO_STATUSES)[number];
export const PO_ACTIONS = ['edit', 'submit', 'approve', 'reject', 'cancel'] as const;
export type PurchaseOrderAction = (typeof PO_ACTIONS)[number];
export type TransitionAction = Exclude<PurchaseOrderAction, 'edit'>;

export interface PurchaseOrderLine {
  sku: string;
  /** Server tra từ SKU; null nếu sản phẩm đã bị xóa sau khi lập đơn. */
  productName: string | null;
  unit: string | null;
  quantity: number;
  /** Decimal chuỗi, ≤ 3 chữ số thập phân (PO-R08). */
  unitPrice: string;
  taxRate: TaxRate;
  /** Decimal chuỗi 2 chữ số, server tính (PO-R10). */
  amount: string;
  tax: string;
}

export interface PurchaseOrder {
  id: string;
  /** Mã do server cấp, có số 0 đầu (PO-000042). */
  code: string;
  supplier: string;
  /** YYYY-MM-DD hoặc null. */
  expectedDate: string | null;
  note: string | null;
  status: PurchaseOrderStatus;
  currency: string;
  subtotal: string;
  taxTotal: string;
  total: string;
  lines: PurchaseOrderLine[];
  rejectionReason: string | null;
  cancelReason: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  /** Dùng cho If-Match / ETag; không hiển thị (U1). */
  version: string;
  submittedAt: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
  /** Thao tác người đang đăng nhập được làm trên đơn này (server tính, PC-09 mức bản ghi). */
  actions: PurchaseOrderAction[];
  /** Có quyền duyệt nhưng bị chặn: tự duyệt đơn mình (PO-R05) hoặc vượt hạn mức (PO-R06). */
  approvalBlock: { reason: 'own' } | { reason: 'limit'; limit: string } | null;
}

export interface PurchaseOrderInput {
  supplier: string;
  expectedDate: string | null;
  note: string | null;
  lines: { sku: string; quantity: number; unitPrice: string; taxRate: TaxRate }[];
}

export interface TransitionInput {
  action: TransitionAction;
  /** PO-R11: trạng thái client đang thấy; khác trên server thì 409. */
  expectedStatus: PurchaseOrderStatus;
  reason?: string;
}

/** Trạng thái đích của từng thao tác (dùng cho "Kiểm tra lại"). */
export const TARGET_STATUS: Record<TransitionAction, PurchaseOrderStatus> = {
  submit: 'submitted',
  approve: 'approved',
  reject: 'rejected',
  cancel: 'cancelled',
};

export interface PurchaseOrderListQuery {
  search?: string;
  status?: PurchaseOrderStatus;
  sort?: string;
  page?: number;
  pageSize?: 25 | 50 | 100;
}

export interface PurchaseOrderPage {
  rows: PurchaseOrder[];
  pageInfo: { page: number; pageSize: number; totalCount: number };
}

/** Số dòng tối đa mỗi đơn (giới hạn kỹ thuật của mock). */
export const MAX_LINES = 50;
export const REASON_MAX = 500;
