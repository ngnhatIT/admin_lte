// Fixture Users: 1.204 bản ghi xác định (không ngẫu nhiên) kèm các ca khó (AC-06, UX-07).
import type { User, UserRole } from '@/modules/users';

const FIRST = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi'];
const MIDDLE = ['Văn', 'Thị', 'Minh', 'Quốc', 'Ngọc', 'Hữu'];
const LAST = ['An', 'Bình', 'Cường', 'Dũng', 'Hà', 'Khánh', 'Linh', 'Phúc', 'Quỳnh', 'Thảo'];
export const DEPTS = ['Kế toán', 'Kinh doanh', 'Vận hành', 'Nhân sự', 'Kho vận'];
const ROLES: UserRole[] = ['operator', 'viewer', 'manager', 'operator', 'viewer', 'administrator'];

export const USER_COUNT = 1204;

const pad = (n: number, w: number) => String(n).padStart(w, '0');

function make(n: number): User {
  const name = `${FIRST[n % FIRST.length]} ${MIDDLE[n % MIDDLE.length]} ${LAST[(n * 7) % LAST.length]}`;
  return {
    id: `u${n}`,
    code: pad(n, 10),
    name,
    email: `user${n}@eaf-demo.vn`,
    role: ROLES[n % ROLES.length]!,
    status: n % 9 === 0 ? 'locked' : 'active',
    department: n % 5 === 0 ? null : DEPTS[n % DEPTS.length]!,
    creditLimit: n % 4 === 0 ? null : `${(n * 13) % 900}.${pad((n * 37) % 1000, 3)}`,
    birthDate:
      n % 6 === 0
        ? null
        : `19${pad(70 + (n % 30), 2)}-${pad(1 + (n % 12), 2)}-${pad(1 + (n % 28), 2)}`,
    createdAt: `2026-${pad(1 + (n % 12), 2)}-${pad(1 + (n % 28), 2)}T08:${pad(n % 60, 2)}:00+07:00`,
    updatedAt: `2026-12-${pad(1 + (n % 18), 2)}T09:${pad(n % 60, 2)}:00+07:00`,
    version: '1',
  };
}

export function buildUsers(): User[] {
  const rows = Array.from({ length: USER_COUNT }, (_, i) => make(i + 1));
  // Ca khó cố định ở đầu danh sách
  rows[0] = {
    ...rows[0]!,
    code: '0000021813', // số 0 đầu
    creditLimit: '128.450', // decimal chuỗi, số 0 cuối
    department: null,
    birthDate: null,
  };
  rows[1] = {
    ...rows[1]!,
    name: 'Nguyễn Thị Quỳnh Như Phương Thảo Trần Hoàng Bảo Ngọc Lan Anh (Phòng Kế hoạch – Đầu tư và Phát triển Thị trường)',
    email: 'ten.rat.dai.quynh.nhu.phuong.thao@eaf-demo.vn',
  };
  rows[2] = {
    ...rows[2]!,
    name: '山田 太郎（営業企画部・海外事業推進グループ・第二営業課長代理）',
    email: 'yamada.taro@eaf-demo.vn',
  };
  rows[3] = {
    ...rows[3]!,
    name: 'Đỗ Mạnh Tuấn',
    role: 'viewer',
    status: 'locked',
    creditLimit: '0.000',
  };
  // FM-13: phòng ban đã bị giải thể, không còn trong danh sách lựa chọn
  rows[4] = { ...rows[4]!, department: 'Phòng Marketing (đã giải thể)' };
  return rows;
}
