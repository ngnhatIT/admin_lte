// PC-22, PC-25: timeout, cancellation, correlation ID, chuẩn hóa lỗi, retry có giới hạn.
import { ApiError, categoryFromStatus, safeMessageFor, type ApiErrorCategory } from './error';

export const config = {
  baseUrl: (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api',
  timeoutMs: 10_000,
};

/** Công tắc mô phỏng dùng để rút ngắn timeout khi kiểm unknown outcome. */
export function setDefaultTimeoutMs(ms: number) {
  config.timeoutMs = ms;
}

/** PC-07, PC-12: lớp auth đăng ký để biết 401 (hết phiên) và 403 (có thể đổi quyền). Không gọi cho `/auth/*`. */
export const authHooks: {
  onUnauthorized?: () => void;
  onForbidden?: () => void;
  /** U9 (PC-04, D-02): chế độ cookie đăng ký ở đây header CSRF cho mutation (vd. `X-CSRF-Token`). */
  csrfHeaders?: () => Record<string, string>;
} = {};

export type Query = Record<string, string | number | boolean | undefined | null>;

export interface RequestOptions {
  query?: Query;
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  headers?: Record<string, string>;
}

const GET_RETRIES = 2;
/** Backoff hủy được: người dùng rời trang/đổi truy vấn (abort) thì dừng chờ ngay. */
const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (signal?.aborted) return resolve();
    const done = () => {
      clearTimeout(t);
      signal?.removeEventListener('abort', done);
      resolve();
    };
    const t = setTimeout(done, ms);
    signal?.addEventListener('abort', done);
  });

function url(path: string, query?: Query) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
  }
  const qs = p.toString();
  return `${config.baseUrl}${path}${qs ? `?${qs}` : ''}`;
}

async function attempt(method: string, path: string, o: RequestOptions, correlationId: string) {
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, o.timeoutMs ?? config.timeoutMs);
  const onAbort = () => ctrl.abort();
  if (o.signal?.aborted) ctrl.abort();
  o.signal?.addEventListener('abort', onAbort);
  const isRead = method === 'GET';
  const fail = (
    category: ApiErrorCategory,
    extra: Partial<ConstructorParameters<typeof ApiError>[0]> = {},
  ) =>
    new ApiError({
      category,
      safeMessage: safeMessageFor(category),
      correlationId,
      // Timeout không retry: GET treo thì thử lại chỉ kéo dài thời gian chờ (3 × timeout) trước khi báo lỗi.
      retryable: isRead && (category === 'network' || category === 'server'),
      // Mutation đã gửi mà không biết kết quả → unknown (UX-05, PC-26)
      outcome: !isRead && (category === 'network' || category === 'timeout') ? 'unknown' : 'failed',
      ...extra,
    });
  try {
    const res = await fetch(url(path, o.query), {
      method,
      credentials: 'include',
      signal: ctrl.signal,
      headers: {
        Accept: 'application/json',
        'X-Correlation-Id': correlationId,
        ...(o.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        // Chỉ mutation mới cần CSRF; GET không đổi trạng thái.
        ...(isRead ? {} : authHooks.csrfHeaders?.()),
        ...o.headers,
      },
      body: o.body !== undefined ? JSON.stringify(o.body) : undefined,
    });
    if (res.ok) {
      // S5: 2xx thân rỗng (204, 201 không body) là thành công, không phải lỗi mạng.
      const text = res.status === 204 ? '' : await res.text();
      return text ? (JSON.parse(text) as unknown) : undefined;
    }
    const data = (await res.json().catch(() => ({}))) as {
      code?: string;
      fieldErrors?: Record<string, string>;
    };
    const category = categoryFromStatus(res.status);
    if (!path.startsWith('/auth/')) {
      if (res.status === 401) authHooks.onUnauthorized?.();
      else if (res.status === 403) authHooks.onForbidden?.();
    }
    throw fail(category, {
      status: res.status,
      code: data.code,
      // U10 (UX-12): không hiện nguyên `message` của server; UI map theo `code`.
      safeMessage: safeMessageFor(category),
      fieldErrors: data.fieldErrors,
      correlationId: res.headers.get('X-Correlation-Id') ?? correlationId,
      retryable: isRead && res.status >= 500,
      // Gateway trả 502/504 cho mutation: không biết server đã commit hay chưa
      outcome: !isRead && (res.status === 502 || res.status === 504) ? 'unknown' : 'failed',
    });
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (timedOut) throw fail('timeout');
    if (o.signal?.aborted) throw fail('aborted', { outcome: 'failed' });
    throw fail('network');
  } finally {
    clearTimeout(timer);
    o.signal?.removeEventListener('abort', onAbort);
  }
}

/** GET retry có giới hạn khi an toàn; POST/PATCH/PUT/DELETE không bao giờ retry (PC-25). */
export async function apiRequest<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const correlationId = crypto.randomUUID();
  const retries = method === 'GET' ? GET_RETRIES : 0;
  for (let i = 0; ; i++) {
    try {
      return (await attempt(method, path, options, correlationId)) as T;
    } catch (e) {
      const retry = e instanceof ApiError && e.retryable && i < retries;
      if (!retry) throw e;
      await sleep(200 * 2 ** i, options.signal);
      if (options.signal?.aborted) throw e;
    }
  }
}

export const api = {
  get: <T>(path: string, o?: RequestOptions) => apiRequest<T>('GET', path, o),
  post: <T>(path: string, body: unknown, o?: RequestOptions) =>
    apiRequest<T>('POST', path, { ...o, body }),
  patch: <T>(path: string, body: unknown, o?: RequestOptions) =>
    apiRequest<T>('PATCH', path, { ...o, body }),
  delete: <T = void>(path: string, o?: RequestOptions) => apiRequest<T>('DELETE', path, o),
};
