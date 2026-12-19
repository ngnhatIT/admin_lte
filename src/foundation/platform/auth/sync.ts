// WS-15: đồng bộ logout / hết hạn / đổi quyền giữa các window cùng origin.
// BroadcastChannel là đường chính; `storage` event là fallback cho trình duyệt không có BroadcastChannel.
// Thông điệp không mang dữ liệu nhạy cảm: người nhận tự hỏi lại backend (`sessionStatus`).
export type SyncMessage = 'logout' | 'expired' | 'refresh';

const NAME = 'eaf.auth';
const KEY = 'eaf.auth.event';
let channel: BroadcastChannel | null | undefined;

function chan(): BroadcastChannel | null {
  if (channel === undefined)
    channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(NAME);
  return channel;
}

export function publish(m: SyncMessage): void {
  const c = chan();
  if (c) c.postMessage(m);
  else localStorage.setItem(KEY, `${m}:${Date.now()}:${Math.random()}`);
}

export function subscribe(fn: (m: SyncMessage) => void): () => void {
  const c = chan();
  const valid = (m: unknown): m is SyncMessage =>
    m === 'logout' || m === 'expired' || m === 'refresh';
  if (c) {
    const h = (e: MessageEvent) => valid(e.data) && fn(e.data);
    c.addEventListener('message', h);
    return () => c.removeEventListener('message', h);
  }
  const h = (e: StorageEvent) => {
    const m = e.key === KEY ? e.newValue?.split(':')[0] : null;
    if (valid(m)) fn(m);
  };
  addEventListener('storage', h);
  return () => removeEventListener('storage', h);
}
