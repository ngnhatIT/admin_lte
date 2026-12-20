// Fixture Products: 320 bản ghi xác định, có ca khó (SKU số 0 đầu, giá decimal chuỗi, tồn kho null, tên Nhật/Việt dài).
import type { Product, ProductCategory } from '@/modules/products';

export const PRODUCT_COUNT = 320;
const CATEGORIES: ProductCategory[] = ['hardware', 'software', 'service', 'supplies'];
const NAMES = [
  'Máy in',
  'Bàn phím',
  'Màn hình',
  'Giấy A4',
  'Phần mềm kế toán',
  'Dịch vụ bảo trì',
  'Cáp mạng',
];
const UNITS: Record<ProductCategory, string> = {
  hardware: 'cái',
  software: 'giấy phép',
  service: 'giờ',
  supplies: 'ream',
};
const DESCRIPTIONS = [
  'Dùng cho văn phòng quy mô vừa. Bảo hành tại nơi sử dụng, đổi mới trong 30 ngày nếu lỗi do nhà sản xuất.',
  'Phiên bản dành cho nhóm 5–20 người dùng. Cập nhật miễn phí trong 12 tháng đầu, hỗ trợ qua email trong giờ hành chính.',
  null,
  'Gói chuẩn của kỳ này. Giá chưa gồm phí vận chuyển và lắp đặt.',
];
const pad = (n: number, w: number) => String(n).padStart(w, '0');

function make(n: number): Product {
  return {
    id: `p${n}`,
    sku: pad(n * 7, 8),
    name: `${NAMES[n % NAMES.length]} mẫu ${pad(n, 3)}`,
    category: CATEGORIES[n % CATEGORIES.length]!,
    price: `${(n * 137) % 5000}.${pad((n * 53) % 100, 2)}`,
    stock: n % 6 === 0 ? null : (n * 11) % 400,
    status: n % 10 === 0 ? 'discontinued' : 'active',
    unit: UNITS[CATEGORIES[n % CATEGORIES.length]!],
    description: DESCRIPTIONS[n % DESCRIPTIONS.length]!,
    createdAt: `2026-${pad(1 + (n % 12), 2)}-${pad(1 + (n % 28), 2)}T08:00:00+07:00`,
    version: '1',
    updatedAt: `2026-12-${pad(1 + (n % 18), 2)}T${pad(8 + (n % 9), 2)}:${pad((n * 7) % 60, 2)}:00+07:00`,
  };
}

export function buildProducts(): Product[] {
  const rows = Array.from({ length: PRODUCT_COUNT }, (_, i) => make(i + 1));
  rows[0] = { ...rows[0]!, sku: '00012345', price: '128.450', stock: 0 };
  rows[1] = {
    ...rows[1]!,
    name: 'Bộ lưu điện công suất lớn dùng cho trung tâm dữ liệu và phòng máy chủ của chi nhánh phía Nam (bảo hành 36 tháng)',
  };
  rows[2] = { ...rows[2]!, name: '業務用ラベルプリンター（耐熱・防水ラベル対応・幅広タイプ）' };
  return rows;
}
