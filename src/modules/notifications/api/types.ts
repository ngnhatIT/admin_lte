// Giả định hợp đồng (design §5.5, đổi được): thông báo suy từ nhật ký phía server, chỉ trả cho người nhận đúng quy tắc.
export const NOTIFICATION_KINDS = ['own-role-changed', 'created', 'deleted', 'denied'] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];
export type NotificationFilter = 'all' | 'unread' | 'read';

export interface AppNotification {
  id: string;
  /** ISO có offset. */
  at: string;
  kind: NotificationKind;
  /** 'users' | 'roles' | ... theo nhật ký. */
  resourceType: string;
  /** Mã nghiệp vụ của bản ghi (giữ số 0 đầu); null khi không gắn bản ghi. */
  resourceRef: string | null;
  /** Id bản ghi khi server còn tìm thấy nó (hiện chỉ có với vai trò): cho phép mở thẳng trang chi tiết. */
  resourceId?: string;
  actor: string;
  read: boolean;
}

export interface NotificationPage {
  rows: AppNotification[];
  total: number;
  unreadCount: number;
}
