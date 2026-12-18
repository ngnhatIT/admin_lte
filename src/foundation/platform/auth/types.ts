// PC-03: hợp đồng auth adapter. Cookie session / OIDC / token do project chọn (D-02); core không biết chi tiết.
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  /** Chỉ để hiển thị; quyền thực tế luôn lấy từ `permissions` (spec §1.2). */
  role: string;
}

export interface SessionInfo {
  user: SessionUser;
  /** Dạng `resource.action`, mặc định deny (PC-09). */
  permissions: string[];
  tenantId: string | null;
}

/** PC-06 */
export type SessionStatus =
  | 'initializing'
  | 'unauthenticated'
  | 'authenticating'
  | 'authenticated'
  | 'reauthenticating'
  | 'expired'
  | 'terminated';

export interface Credentials {
  email: string;
  password: string;
}

export interface AuthAdapter {
  /** Khôi phục session hiện có; null nếu chưa đăng nhập. */
  initialize(signal?: AbortSignal): Promise<SessionInfo | null>;
  signIn(credentials: Credentials): Promise<SessionInfo>;
  signOut(): Promise<void>;
  sessionStatus(signal?: AbortSignal): Promise<SessionInfo | null>;
  /** PC-05: không được làm rời trang hiện tại khi có draft. */
  reauthenticate(credentials: Credentials): Promise<SessionInfo>;
  refresh?(): Promise<SessionInfo>;
}
