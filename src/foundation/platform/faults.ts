// REL-02: điểm tiêm lỗi để kiểm cô lập lỗi. Rỗng ở production; mock bật bằng `?mock.fault=<id>[,<id>]`.
let active: ReadonlySet<string> = new Set();

export const setFaults = (ids: readonly string[]) => {
  active = new Set(ids);
};

/** Gọi trong lúc render của một khối; ném lỗi nếu `id` đang bị tiêm lỗi. */
export function faultPoint(id: string): void {
  if (active.has(id)) throw new Error(`Injected fault: ${id}`);
}
