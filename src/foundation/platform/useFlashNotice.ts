import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';

/**
 * P2: thông báo "Đã lưu/Đã xóa" truyền qua `location.state` chỉ báo một lần (gọi `onNotice`, trang
 * hiện toast theo UX-06); đọc xong thì xóa khỏi history để F5/Back không báo lại. Trang được giữ
 * mounted (KeepAlive) vẫn nhận thông báo mới.
 */
export function useFlashNotice<T extends string>(onNotice: (notice: T) => void): void {
  const location = useLocation();
  const navigate = useNavigate();
  const incoming = (location.state as { notice?: T } | null)?.notice;
  const handled = useRef<string | null>(null); // StrictMode chạy effect hai lần: không báo trùng
  useEffect(() => {
    if (!incoming || handled.current === location.key) return;
    handled.current = location.key;
    onNotice(incoming);
    void navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    // chỉ phản ứng khi điều hướng mới mang thông báo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);
}
