import { delay, HttpResponse } from 'msw';
import { accounts, type MockAccount } from '../fixtures/accounts';
import { getSimulation } from '../simulation';

// "Cookie phía server" của mock. Lưu localStorage để mọi cửa sổ cùng origin dùng chung một session
// (bước 15). Chỉ chứa id tài khoản mock, không có token/secret.
const KEY = 'eaf.mock.session';
export const mockSession = {
  get: (): string | null =>
    typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY),
  set: (id: string) => localStorage.setItem(KEY, id),
  clear: () => localStorage.removeItem(KEY),
};
// "Server thu hồi quyền" (AC-28): danh sách quyền bị bỏ, dùng chung giữa các cửa sổ như session.
const REVOKED = 'eaf.mock.revoked';
export const withRevocations = (a: MockAccount): MockAccount => {
  const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(REVOKED);
  const gone: string[] = raw ? (JSON.parse(raw) as string[]) : [];
  return gone.length ? { ...a, permissions: a.permissions.filter((p) => !gone.includes(p)) } : a;
};
export const currentAccount = (): MockAccount | undefined => {
  const a = accounts.find((x) => x.id === mockSession.get());
  return a && withRevocations(a);
};

export function respond(request: Request, body: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('X-Correlation-Id', request.headers.get('X-Correlation-Id') ?? 'mock');
  return body === null
    ? new HttpResponse(null, { ...init, headers })
    : HttpResponse.json(body, { ...init, headers });
}

export const fail = (
  request: Request,
  status: number,
  code: string,
  fieldErrors?: Record<string, string>,
) => respond(request, { code, fieldErrors }, { status });

/** Áp công tắc mô phỏng; trả Response nếu cần dừng ở đây. */
export async function simulate(request: Request) {
  const s = getSimulation();
  if (s.latencyMs) await delay(s.latencyMs);
  const isRead = request.method === 'GET';
  const applies = s.errorOn === 'all' || (s.errorOn === 'read') === isRead;
  if (s.error && applies) return fail(request, s.error, 'SIMULATED_ERROR');
}

/** Sau khi commit: không bao giờ phản hồi (unknown outcome). */
export async function maybeNoReply() {
  if (getSimulation().unknown) await delay('infinite');
}

/**
 * Backend enforce mọi request (PC-11): công tắc mô phỏng → 401 nếu chưa đăng nhập → 403 nếu thiếu quyền.
 * Trả Response khi phải dừng.
 */
export async function guard(request: Request, permission?: string) {
  const sim = await simulate(request);
  if (sim) return sim;
  const a = currentAccount();
  if (!a) return fail(request, 401, 'UNAUTHENTICATED');
  if (permission && !a.permissions.includes(permission)) return fail(request, 403, 'FORBIDDEN');
}
