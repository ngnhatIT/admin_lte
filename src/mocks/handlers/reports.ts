// Báo cáo (design §5.5): số liệu gộp phía server theo kỳ hiện tại (tháng/quý/năm tới hôm nay).
// Sản phẩm là ảnh chụp hiện tại (danh mục đang có, không phải số tạo mới trong kỳ); thao tác lấy từ nhật ký trong kỳ.
import { http } from 'msw';
import { AUDIT_ACTIONS } from '@/modules/audit';
import { PRODUCT_CATEGORIES } from '@/modules/products';
import { auditDb } from './auditLog';
import { currentAccount, fail, guard, respond } from './common';
import { productsDb } from './products';
import { usersDb } from './users';

export type Period = 'month' | 'quarter' | 'year';
const PERIODS: Period[] = ['month', 'quarter', 'year'];
const pad = (n: number) => String(n).padStart(2, '0');

/** Mốc đầu kỳ (giờ địa phương) và danh sách khóa nhóm: ngày (tháng) hoặc tháng (quý, năm). */
export function periodRange(period: Period, now = new Date()) {
  const y = now.getFullYear();
  const m = now.getMonth();
  const startMonth = period === 'month' ? m : period === 'quarter' ? m - (m % 3) : 0;
  const from = new Date(y, startMonth, 1);
  const keys: string[] = [];
  if (period === 'month')
    for (let d = 1; d <= now.getDate(); d++) keys.push(`${y}-${pad(m + 1)}-${pad(d)}`);
  else for (let i = startMonth; i <= m; i++) keys.push(`${y}-${pad(i + 1)}`);
  return { from, keys };
}

const count = <T>(keys: readonly string[], items: T[], keyOf: (x: T) => string) =>
  keys.map((key) => ({ key, count: items.filter((x) => keyOf(x) === key).length }));

export function buildReport(period: Period, now = new Date()) {
  const { from, keys } = periodRange(period, now);
  const inRange = (iso: string) => {
    const t = Date.parse(iso);
    return t >= from.getTime() && t <= now.getTime();
  };
  const len = period === 'month' ? 10 : 7;
  return {
    period,
    // Ngày địa phương (fmt.date đọc phần YYYY-MM-DD; toISOString sẽ lùi về ngày trước ở UTC+7).
    from: `${from.getFullYear()}-${pad(from.getMonth() + 1)}-01`,
    to: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    newUsers: count(
      keys,
      usersDb().filter((u) => inRange(u.createdAt)),
      (u) => u.createdAt.slice(0, len),
    ),
    productsByCategory: count(PRODUCT_CATEGORIES, productsDb, (p) => p.category),
    productsByStatus: count(['active', 'discontinued'], productsDb, (p) => p.status),
    actionsByType: count(
      AUDIT_ACTIONS,
      auditDb.filter((e) => inRange(e.at)),
      (e) => e.action,
    ),
  };
}

export const reportsHandlers = [
  http.get('*/api/reports', async ({ request }) => {
    const sim = await guard(request, 'reports.read');
    if (sim) return sim;
    const period = new URL(request.url).searchParams.get('period') ?? 'month';
    if (!PERIODS.includes(period as Period)) return fail(request, 400, 'INVALID_PERIOD');
    // P2: số đếm thao tác lấy từ nhật ký nên chỉ trả cho người có audit.read (cùng chính sách với Tổng quan).
    const { actionsByType, ...rest } = buildReport(period as Period);
    const audit = currentAccount()?.permissions.includes('audit.read');
    return respond(request, audit ? { ...rest, actionsByType } : rest);
  }),
];
