// Fixture Đơn mua hàng: đủ 5 trạng thái, mã có số 0 đầu, nhà cung cấp tên Việt/Nhật dài, ngày dự kiến null,
// dòng trỏ SKU đã xóa (po7). po1–po4 là ca demo cố định cho quy tắc duyệt (PO-R05, R06).
import type { PurchaseOrderInput, PurchaseOrderStatus, TaxRate } from '@/modules/purchase-orders';

const SUPPLIERS = [
  'Công ty TNHH Thiết bị Văn phòng Đông Nam Á',
  '株式会社山田商事 東京本社 調達部',
  'Nhà phân phối Minh Long',
  'Công ty Cổ phần Phần mềm Sao Việt',
];
const STATUSES: PurchaseOrderStatus[] = ['draft', 'submitted', 'approved', 'rejected', 'cancelled'];
const RATES: TaxRate[] = [10, 10, 8, 5, 0];
const ADMIN = { id: 'a1', name: 'Quản trị viên' };
const MANAGER = { id: 'a2', name: 'Trần Quản Lý' };
const pad = (n: number, w: number) => String(n).padStart(w, '0');

export interface PurchaseOrderSeed extends PurchaseOrderInput {
  n: number;
  status: PurchaseOrderStatus;
  createdById: string;
  createdBy: string;
  createdAt: string;
  rejectionReason: string | null;
  cancelReason: string | null;
  decidedBy: string | null;
}

export function buildPurchaseOrders(count = 24): PurchaseOrderSeed[] {
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    const sku = (k: number) => pad((((n * 13 + k * 29) % 320) + 1) * 7, 8); // SKU của productsDb (trừ p1)
    // Ca demo: po1 nhỏ do Manager lập; po2 nhỏ do Admin lập; po3 vượt hạn mức Manager; po4 bị từ chối.
    const demo: Partial<PurchaseOrderSeed> =
      n === 1
        ? { status: 'submitted', createdById: MANAGER.id, createdBy: MANAGER.name }
        : n === 2
          ? { status: 'submitted', createdById: ADMIN.id, createdBy: ADMIN.name }
          : n === 3
            ? {
                status: 'submitted',
                createdById: ADMIN.id,
                createdBy: ADMIN.name,
                lines: [{ sku: '00000014', quantity: 400, unitPrice: '274.06', taxRate: 10 }],
              }
            : n === 4
              ? { status: 'rejected', rejectionReason: 'Giá cao hơn báo giá đã thống nhất.' }
              : {};
    const who = n % 2 ? ADMIN : MANAGER;
    const status = demo.status ?? STATUSES[n % STATUSES.length]!;
    return {
      n,
      status, // trước đây thiếu dòng này: chỉ 4 đơn demo có trạng thái, 20 đơn còn lại là undefined
      supplier: SUPPLIERS[n % SUPPLIERS.length]!,
      expectedDate:
        n % 5 === 0 ? null : `2027-${pad(1 + (n % 12), 2)}-${pad(1 + ((n * 3) % 28), 2)}`,
      note: n % 3 === 0 ? 'Giao trong giờ hành chính, liên hệ kho trước 1 ngày.' : null,
      lines: [
        ...Array.from({ length: 1 + (n % 4) }, (_, k) => ({
          sku: sku(k),
          quantity: 1 + ((n * (k + 3)) % 40),
          unitPrice: `${(n * 37 + k * 11) % 900}.${pad((n * 7 + k) % 100, 2)}`,
          taxRate: RATES[(n + k) % RATES.length]!,
        })),
        ...(n === 7
          ? [{ sku: '99999999', quantity: 2, unitPrice: '15.5', taxRate: 10 as TaxRate }]
          : []),
      ],
      createdById: who.id,
      createdBy: who.name,
      createdAt: `2026-${pad(1 + (n % 12), 2)}-${pad(1 + (n % 27), 2)}T09:30:00+07:00`,
      rejectionReason: status === 'rejected' ? 'Cần bổ sung báo giá thứ hai.' : null,
      cancelReason: status === 'cancelled' && n % 2 ? 'Nhà cung cấp ngừng mặt hàng.' : null,
      decidedBy:
        status === 'approved' || status === 'rejected'
          ? who === ADMIN
            ? MANAGER.name
            : ADMIN.name
          : null,
      ...demo,
    } as PurchaseOrderSeed;
  });
}
