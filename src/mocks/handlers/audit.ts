import { http } from 'msw';
import type { AuditEvent } from '@/modules/audit';
import { auditDb as db } from './auditLog';
import { cmpTime, todayInBusinessZone } from './compare';
import { currentAccount, guard, respond } from './common';

const SORTABLE = ['at', 'actor', 'action', 'result'] as const;
type SortKey = (typeof SORTABLE)[number];

export const auditHandlers = [
  http.get('*/api/audit', async ({ request }) => {
    const sim = await guard(request, 'audit.read');
    if (sim) return sim;
    const q = new URL(request.url).searchParams;
    const search = (q.get('search') ?? '').trim().toLowerCase();
    const pageSize = Math.min(100, Math.max(1, Number(q.get('pageSize')) || 25));
    const page = Math.max(1, Number(q.get('page')) || 1);
    // Khoảng ngày tính theo ngày của sự kiện ở múi giờ nghiệp vụ, cả hai đầu.
    const from = q.get('from');
    const to = q.get('to');
    const day = (at: string) => todayInBusinessZone(new Date(at));
    let rows = db.filter(
      (e) =>
        (!from || day(e.at) >= from) &&
        (!to || day(e.at) <= to) &&
        (!q.get('action') || e.action === q.get('action')) &&
        (!q.get('result') || e.result === q.get('result')) &&
        (!q.get('resourceType') || e.resourceType === q.get('resourceType')) &&
        (!q.get('resourceRef') || e.resourceRef === q.get('resourceRef')) &&
        (!search ||
          [e.actor, e.resourceRef ?? '', e.correlationId].some((v) =>
            v.toLowerCase().includes(search),
          )),
    );
    const sorts = (q.get('sort') ?? 'at:desc')
      .split(',')
      .map((s) => s.split(':') as [string, string?])
      .filter((s): s is [SortKey, string?] => (SORTABLE as readonly string[]).includes(s[0]));
    const num = (e: AuditEvent) => Number(e.id.slice(1));
    rows = [...rows].sort((a, b) => {
      for (const [key, dir] of sorts) {
        const x = a[key];
        const y = b[key];
        const c = key === 'at' ? Math.sign(cmpTime(x, y)) : x < y ? -1 : x > y ? 1 : 0;
        if (c) return dir === 'desc' ? -c : c;
      }
      return num(a) - num(b);
    });
    return respond(request, {
      rows: rows.slice((page - 1) * pageSize, page * pageSize),
      pageInfo: { page, pageSize, totalCount: rows.length },
    });
  }),

  // Hoạt động của chính mình (Hồ sơ v2): không cần audit.read; chỉ sự kiện có actor là tên tài khoản.
  // shortcut: so theo tên vì nhật ký mock ghi actor là tên; backend thật nên lọc theo user id.
  http.get('*/api/account/activity', async ({ request }) => {
    const sim = await guard(request);
    if (sim) return sim;
    const me = currentAccount()!.name;
    const limit = Math.min(
      50,
      Math.max(1, Number(new URL(request.url).searchParams.get('limit')) || 20),
    );
    const rows = db
      .filter((e) => e.actor === me)
      .sort((a, b) => cmpTime(b.at, a.at))
      .slice(0, limit);
    return respond(request, { rows });
  }),
];
