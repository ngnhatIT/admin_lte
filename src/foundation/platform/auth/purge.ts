// WS-13, PC-07: đăng xuất/hết quyền phải dọn state phía client. Nơi giữ state đăng ký hàm dọn ở đây.
const handlers = new Set<() => void>();

export function onPurge(fn: () => void): () => void {
  handlers.add(fn);
  return () => handlers.delete(fn);
}

export function purgeAll(): void {
  for (const fn of handlers) fn();
}

// WS-13, PC-12: quyền đổi (không đăng xuất) thì chỉ dọn dữ liệu và tab bị ảnh hưởng, không xóa phiên.
const permHandlers = new Set<() => void>();

export function onPermissionsChanged(fn: () => void): () => void {
  permHandlers.add(fn);
  return () => permHandlers.delete(fn);
}

export function purgeForPermissionChange(): void {
  for (const fn of permHandlers) fn();
}

// S3: đăng nhập lại xong thì query đang ở trạng thái lỗi (401) phải tải lại; không replay mutation.
const reauthHandlers = new Set<() => void>();

export function onReauthenticated(fn: () => void): () => void {
  reauthHandlers.add(fn);
  return () => reauthHandlers.delete(fn);
}

export function notifyReauthenticated(): void {
  for (const fn of reauthHandlers) fn();
}
