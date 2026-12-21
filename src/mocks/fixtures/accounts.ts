// Tài khoản thử (chỉ tồn tại trong mock, không phải secret thật) — CLAUDE.md §7.
// Quyền do "backend" trả về theo resource.action; client không suy từ tên role (spec §1.2).
export interface MockAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: 'administrator' | 'manager' | 'operator' | 'viewer';
  permissions: string[];
}

const READ = ['overview.read', 'users.read', 'products.read'];

export const accounts: MockAccount[] = [
  {
    id: 'a1',
    name: 'Quản trị viên',
    email: 'admin@eaf-demo.vn',
    password: 'demo',
    role: 'administrator',
    permissions: [
      ...READ,
      'users.create',
      'users.update',
      'users.delete',
      'users.lock',
      'users.assign-role',
      'users.export',
      'products.create',
      'products.update',
      'products.delete',
      'products.export',
      'settings.read',
      'settings.update',
      'roles.read',
      'roles.create',
      'roles.update',
      'roles.delete',
      'audit.read',
      'audit.export',
      'reports.read',
      'purchase-orders.read',
      'purchase-orders.create',
      'purchase-orders.update',
      'purchase-orders.approve',
      'purchase-orders.export',
    ],
  },
  {
    id: 'a2',
    name: 'Trần Quản Lý',
    email: 'manager@eaf-demo.vn',
    password: 'demo',
    role: 'manager',
    permissions: [
      ...READ,
      'users.update',
      'users.lock',
      'users.export',
      'products.create',
      'products.update',
      'products.export',
      'settings.read',
      'reports.read',
      'purchase-orders.read',
      'purchase-orders.create',
      'purchase-orders.update',
      'purchase-orders.approve',
      'purchase-orders.export',
    ],
  },
  {
    id: 'a3',
    name: '山田 太郎',
    email: 'operator@eaf-demo.vn',
    password: 'demo',
    role: 'operator',
    permissions: [...READ, 'users.create', 'users.update'],
  },
  {
    id: 'a4',
    name: 'Lê Chỉ Xem',
    email: 'viewer@eaf-demo.vn',
    password: 'demo',
    role: 'viewer',
    permissions: READ,
  },
];
