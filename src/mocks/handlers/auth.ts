import { http } from 'msw';
import type { SessionInfo } from '@/foundation/platform/auth';
import { accounts } from '../fixtures/accounts';
import { record } from './auditLog';
import { fail, mockSession, respond, simulate, withRevocations } from './common';

function info(id: string): SessionInfo | null {
  const found = accounts.find((x) => x.id === id);
  const a = found && withRevocations(found);
  return a
    ? {
        user: { id: a.id, name: a.name, email: a.email, role: a.role },
        permissions: a.permissions,
        tenantId: null,
      }
    : null;
}

export const authHandlers = [
  http.get('*/api/auth/session', async ({ request }) => {
    const sim = await simulate(request);
    if (sim) return sim;
    const id = mockSession.get();
    const s = id ? info(id) : null;
    return respond(request, { session: s });
  }),

  http.post('*/api/auth/login', async ({ request }) => {
    const sim = await simulate(request);
    if (sim) return sim;
    const body = (await request.json()) as { email?: string; password?: string };
    const a = accounts.find(
      (x) => x.email === body.email?.trim().toLowerCase() && x.password === body.password,
    );
    // Thông điệp chung, không cho biết email hay mật khẩu sai (PC-08).
    if (!a) return fail(request, 401, 'INVALID_CREDENTIALS');
    mockSession.set(a.id);
    record('sign-in', 'session', null, { actor: a.name });
    return respond(request, info(a.id));
  }),

  // Không phân biệt email có hay không có tài khoản: luôn 204 (PC-08). Không gửi mail thật.
  http.post('*/api/auth/forgot-password', async ({ request }) => {
    const sim = await simulate(request);
    if (sim) return sim;
    const body = (await request.json()) as { email?: string };
    if (!body.email?.trim()) return fail(request, 400, 'VALIDATION');
    return respond(request, null, { status: 204 });
  }),

  http.post('*/api/auth/logout', async ({ request }) => {
    const sim = await simulate(request);
    if (sim) return sim;
    record('sign-out', 'session', null);
    mockSession.clear();
    return respond(request, null, { status: 204 });
  }),
];
