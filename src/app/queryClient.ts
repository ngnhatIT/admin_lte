import { QueryClient } from '@tanstack/react-query';
import { onPurge } from '@/foundation/platform/auth';

// API client đã tự retry GET có giới hạn (PC-25) nên query không retry thêm.
export const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
// WS-13: đăng xuất / hết quyền thì xóa cache dữ liệu protected.
onPurge(() => queryClient.clear());
