// WS-13, PC-07: đăng xuất/hết quyền phải dọn state phía client. Nơi giữ state đăng ký hàm dọn ở đây.
const handlers = new Set<() => void>();

export function onPurge(fn: () => void): () => void {
  handlers.add(fn);
  return () => handlers.delete(fn);
}

export function purgeAll(): void {
  for (const fn of handlers) fn();
}
