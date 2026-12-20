// Hợp đồng API Products — giả định theo spec §4.2 (chưa có openapi.yaml, D-03). Decimal luôn là chuỗi; SKU là chuỗi (giữ số 0 đầu).
export type ProductCategory = 'hardware' | 'software' | 'service' | 'supplies';
export const PRODUCT_CATEGORIES: readonly ProductCategory[] = [
  'hardware',
  'software',
  'service',
  'supplies',
];
export type ProductStatus = 'active' | 'discontinued';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  /** Decimal dạng chuỗi, ví dụ "128.450". Chưa có quy tắc tiền tệ nên hiển thị nguyên văn. */
  price: string;
  /** null = không theo dõi tồn kho. */
  stock: number | null;
  status: ProductStatus;
  /** Đơn vị tính hiển thị nguyên văn (giả định mock, chưa có danh mục đơn vị). */
  unit: string;
  /** Mô tả dài, có thể null. */
  description: string | null;
  createdAt: string;
  updatedAt: string;
  /** Dùng cho If-Match / ETag; không hiển thị (U1). */
  version: string;
}

/** Dữ liệu client được phép gửi khi tạo/sửa; id, createdAt, updatedAt do server đặt. */
export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'version'>;

export interface ProductListQuery {
  search?: string;
  category?: ProductCategory;
  status?: ProductStatus;
  /** "field:asc|desc". */
  sort?: string;
  page?: number;
  pageSize?: 25 | 50 | 100;
}

export interface ProductPage {
  rows: Product[];
  pageInfo: { page: number; pageSize: number; totalCount: number };
}
