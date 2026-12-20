// Fixture Đơn mua hàng: mã có số 0 đầu, nhà cung cấp tên Việt/Nhật dài, ngày dự kiến null, dòng trỏ SKU đã xóa.
import type { PurchaseOrderInput } from '@/modules/purchase-orders';

const SUPPLIERS = [
  'Công ty TNHH Thiết bị Văn phòng Đông Nam Á',
  '株式会社山田商事 東京本社 調達部',
  'Nhà phân phối Minh Long',
  'Công ty Cổ phần Phần mềm Sao Việt',
];
const pad = (n: number, w: number) => String(n).padStart(w, '0');

export interface PurchaseOrderSeed extends PurchaseOrderInput {
  n: number;
  createdBy: string;
  createdAt: string;
}

export function buildPurchaseOrders(count = 24): PurchaseOrderSeed[] {
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    const sku = (k: number) => pad((((n * 13 + k * 29) % 320) + 1) * 7, 8); // SKU của productsDb
    return {
      n,
      supplier: SUPPLIERS[n % SUPPLIERS.length]!,
      expectedDate:
        n % 5 === 0 ? null : `2026-${pad(1 + (n % 12), 2)}-${pad(1 + ((n * 3) % 28), 2)}`,
      note: n % 3 === 0 ? 'Giao trong giờ hành chính, liên hệ kho trước 1 ngày.' : null,
      lines: [
        ...Array.from({ length: 1 + (n % 4) }, (_, k) => ({
          sku: sku(k),
          quantity: 1 + ((n * (k + 3)) % 40),
        })),
        ...(n === 7 ? [{ sku: '99999999', quantity: 2 }] : []), // sản phẩm đã bị xóa
      ],
      createdBy: n % 2 ? 'Quản trị viên' : 'Trần Quản Lý',
      createdAt: `2026-${pad(1 + (n % 12), 2)}-${pad(1 + (n % 27), 2)}T09:30:00+07:00`,
    };
  });
}
