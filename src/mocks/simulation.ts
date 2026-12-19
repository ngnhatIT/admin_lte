// Công tắc mô phỏng: trễ, lỗi HTTP, mất phản hồi sau commit (unknown outcome).
// Bật bằng query `?mock.latency=800&mock.error=503&mock.errorOn=write&mock.unknown=1&mock.timeoutMs=500`
// `&mock.fault=overview.users` (tiêm lỗi render một khối)
// (lưu sessionStorage để giữ khi điều hướng trong app); `?mock.reset=1` để xóa.
import { setDefaultTimeoutMs } from '@/foundation/platform/api';
import { setFaults } from '@/foundation/platform/faults';

export interface Simulation {
  latencyMs: number;
  /** Mọi request trả mã này (vd 401, 403, 409, 422, 429, 500, 503). */
  error: number | null;
  /** Giới hạn `error` cho đọc (GET) hoặc ghi (còn lại). Mặc định áp cho tất cả. */
  errorOn: 'all' | 'read' | 'write';
  /** Mutation được commit nhưng không bao giờ có phản hồi → client timeout. */
  unknown: boolean;
  /** Timeout phía client (ms) để thử unknown outcome nhanh. */
  timeoutMs: number | null;
  /** REL-02: id các khối bị tiêm lỗi render (vd. `overview.users`). */
  faults: string[];
}

const KEY = 'eaf.mock.sim';
const OFF: Simulation = {
  latencyMs: 0,
  error: null,
  errorOn: 'all',
  unknown: false,
  timeoutMs: null,
  faults: [],
};
let current: Simulation = { ...OFF };

const hasWindow = typeof window !== 'undefined';

function apply(s: Simulation) {
  current = s;
  if (s.timeoutMs) setDefaultTimeoutMs(s.timeoutMs);
  setFaults(s.faults);
  if (hasWindow) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      // storage bị chặn: công tắc chỉ có hiệu lực trong phiên
    }
  }
}

export const getSimulation = (): Simulation => current;
export function setSimulation(p: Partial<Simulation>) {
  apply({ ...current, ...p });
}
export const resetSimulation = () => apply({ ...OFF });

const int = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : null);

export function initSimulationFromUrl() {
  if (!hasWindow) return;
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Simulation | null;
    if (saved) current = { ...OFF, ...saved };
  } catch {
    // dữ liệu hỏng: bỏ qua
  }
  const q = new URLSearchParams(window.location.search);
  if (q.get('mock.reset') === '1') return resetSimulation();
  const next = { ...current };
  if (q.has('mock.latency')) next.latencyMs = int(q.get('mock.latency')) ?? 0;
  if (q.has('mock.error')) next.error = int(q.get('mock.error'));
  if (q.has('mock.errorOn')) {
    const v = q.get('mock.errorOn');
    next.errorOn = v === 'read' || v === 'write' ? v : 'all';
  }
  if (q.has('mock.unknown')) next.unknown = q.get('mock.unknown') === '1';
  if (q.has('mock.fault')) next.faults = (q.get('mock.fault') ?? '').split(',').filter(Boolean);
  if (q.has('mock.timeoutMs')) next.timeoutMs = int(q.get('mock.timeoutMs'));
  apply(next);
}
