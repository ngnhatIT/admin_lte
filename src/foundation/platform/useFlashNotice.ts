import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

/**
 * P2: thông báo "Đã lưu/Đã xóa" truyền qua `location.state` chỉ hiện một lần; đọc xong thì xóa khỏi
 * history để F5/Back không hiện lại. Trang được giữ mounted (KeepAlive) vẫn nhận thông báo mới.
 */
export function useFlashNotice<T extends string>(): T | undefined {
  const location = useLocation();
  const navigate = useNavigate();
  const incoming = (location.state as { notice?: T } | null)?.notice;
  const [notice, setNotice] = useState(incoming);
  useEffect(() => {
    if (!incoming) return;
    // Đồng bộ từ history của router (hệ ngoài React) rồi xóa state ngay bên dưới.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNotice(incoming);
    void navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    // chỉ phản ứng khi điều hướng mới mang thông báo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);
  return notice;
}
