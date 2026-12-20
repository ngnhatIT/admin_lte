// Giả định hợp đồng (design §5.5, Roadmap 38). Chỉ có trạng thái Nháp: chuyển trạng thái, người duyệt,
// hạn mức, thuế và làm tròn (D-09) chưa có quy tắc nên chưa có thành tiền.
export type PurchaseOrderStatus = 'draft';

export interface PurchaseOrderLine {
  sku: string;
  /** Server tra từ SKU; null nếu sản phẩm đã bị xóa sau khi lập đơn. */
  productName: string | null;
  unit: string | null;
  quantity: number;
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
  lines: PurchaseOrderLine[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrderInput {
  supplier: string;
  expectedDate: string | null;
  note: string | null;
  lines: { sku: string; quantity: number }[];
}

export interface PurchaseOrderListQuery {
  search?: string;
  sort?: string;
  page?: number;
  pageSize?: 25 | 50 | 100;
}

export interface PurchaseOrderPage {
  rows: PurchaseOrder[];
  pageInfo: { page: number; pageSize: number; totalCount: number };
}

/** Số dòng tối đa mỗi đơn (giới hạn kỹ thuật của mock, không phải quy tắc nghiệp vụ). */
export const MAX_LINES = 50;
