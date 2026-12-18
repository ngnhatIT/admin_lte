// PC-23: mô hình lỗi chuẩn. outcome 'unknown' = đã gửi nhưng không biết server có commit hay chưa (UX-05).
export type ApiErrorCategory =
  | 'validation'
  | 'auth'
  | 'forbidden'
  | 'not-found'
  | 'conflict'
  | 'rate-limit'
  | 'server'
  | 'network'
  | 'timeout'
  | 'aborted';

export interface ApiErrorInit {
  category: ApiErrorCategory;
  status?: number;
  code?: string;
  /** Thông điệp an toàn để hiển thị; không chứa mã kỹ thuật thô (UX-12). */
  safeMessage: string;
  fieldErrors?: Record<string, string>;
  correlationId: string;
  retryable: boolean;
  outcome: 'failed' | 'unknown';
}

export class ApiError extends Error implements ApiErrorInit {
  category!: ApiErrorCategory;
  status?: number;
  code?: string;
  safeMessage!: string;
  fieldErrors?: Record<string, string>;
  correlationId!: string;
  retryable!: boolean;
  outcome!: 'failed' | 'unknown';
  constructor(init: ApiErrorInit) {
    super(init.safeMessage);
    this.name = 'ApiError';
    Object.assign(this, init);
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}

const SAFE: Record<ApiErrorCategory, string> = {
  validation: 'Dữ liệu chưa hợp lệ. Hãy kiểm tra các trường được đánh dấu.',
  auth: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  forbidden: 'Bạn không có quyền thực hiện thao tác này.',
  'not-found': 'Không tìm thấy dữ liệu.',
  conflict: 'Dữ liệu đã được người khác thay đổi. Hãy tải lại rồi thử lại.',
  'rate-limit': 'Hệ thống đang bận. Vui lòng thử lại sau ít phút.',
  server: 'Không thể hoàn tất do lỗi hệ thống. Vui lòng thử lại sau.',
  network: 'Không kết nối được tới hệ thống. Hãy kiểm tra mạng.',
  timeout: 'Hệ thống phản hồi quá lâu.',
  aborted: 'Yêu cầu đã bị hủy.',
};

/** Ánh xạ HTTP → category (PC-23). */
export function categoryFromStatus(status: number): ApiErrorCategory {
  if (status === 400 || status === 422) return 'validation';
  if (status === 401) return 'auth';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not-found';
  if (status === 409 || status === 412) return 'conflict';
  if (status === 429) return 'rate-limit';
  return 'server';
}

export const safeMessageFor = (c: ApiErrorCategory) => SAFE[c];
