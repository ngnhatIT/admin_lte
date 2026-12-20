import { api, isApiError } from '@/foundation/platform/api';
import type { AuthAdapter, SessionInfo } from '@/foundation/platform/auth/types';

/** Cookie-session adapter: backend đặt cookie httpOnly, client chỉ gọi /auth/*. */
// Giả định hợp đồng (D-03): chưa đăng nhập vẫn trả 200 `{ session: null }`, không phải 401 — để lần mở
// trang đầu tiên không sinh lỗi mạng. 401 vẫn được coi là "chưa có session" nếu backend thật trả vậy.
async function current(signal?: AbortSignal): Promise<SessionInfo | null> {
  try {
    return (await api.get<{ session: SessionInfo | null }>('/auth/session', { signal })).session;
  } catch (e) {
    if (isApiError(e) && e.category === 'auth') return null;
    throw e;
  }
}

export const cookieAuthAdapter: AuthAdapter = {
  initialize: current,
  sessionStatus: current,
  signIn: (c) => api.post<SessionInfo>('/auth/login', c),
  reauthenticate: (c) => api.post<SessionInfo>('/auth/login', c),
  signOut: () => api.post<void>('/auth/logout', {}),
};

/** Giả định hợp đồng: luôn 204 dù email có tồn tại hay không (PC-08). */
export const requestPasswordReset = (email: string) =>
  api.post<void>('/auth/forgot-password', { email });
