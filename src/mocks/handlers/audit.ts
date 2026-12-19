import { http } from 'msw';
import type { AuditEvent } from '@/modules/audit';
import { buildAudit } from '../fixtures/audit';
import { guard, respond } from './common';

const db: AuditEvent[] = buildAudit();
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
    let rows = db.filter(
      (e) =>
        (!q.get('action') || e.action === q.get('action')) &&
        (!q.get('result') || e.result === q.get('result')) &&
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
        const c = x < y ? -1 : x > y ? 1 : 0;
        if (c) return dir === 'desc' ? -c : c;
      }
      return num(a) - num(b);
    });
    return respond(request, {
      rows: rows.slice((page - 1) * pageSize, page * pageSize),
      pageInfo: { page, pageSize, totalCount: rows.length },
    });
  }),
];
