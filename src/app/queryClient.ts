import { QueryClient } from '@tanstack/react-query';
import { onPermissionsChanged, onPurge, onReauthenticated } from '@/foundation/platform/auth';

// API client đã tự retry GET có giới hạn (PC-25) nên query không retry thêm.
export const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
// WS-13: đăng xuất / hết quyền thì xóa cache dữ liệu protected.
onPurge(() => queryClient.clear());
// PC-12: đổi quyền → bỏ cache không dùng, query đang mở tải lại (sẽ gặp 403 → màn Forbidden nếu mất quyền).
onPermissionsChanged(() => {
  queryClient.removeQueries({ type: 'inactive' });
  void queryClient.invalidateQueries();
});
// S3: sau đăng nhập lại, chỉ tải lại query đang lỗi (mutation không bao giờ replay).
onReauthenticated(() => {
  void queryClient.refetchQueries({ predicate: (q) => q.state.status === 'error' });
});
