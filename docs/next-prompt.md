# Trạng thái và việc tiếp theo

**Trạng thái:** Bước 01–20 xong trên dữ liệu mock (xem `Roadmap.md`, mục "Nhật ký tiến độ"). Bàn giao ở `docs/handover-mvp.md`; cách chạy ở `README.md`. Các commit Bước 15–20 chưa push lên remote.

Giai đoạn 5 (P1) và 6 (P2) chỉ bắt đầu khi được yêu cầu và khi D-02, D-03 đã chốt (Roadmap).

## Cần người quyết định trước khi làm tiếp

1. Cung cấp canvas "EAF Users screens" để đối chiếu thiết kế (AC-27) và hoàn tất rà soát AC-34.
2. Chốt hai mục R-01 còn "Có": Settings lặp theme/ngôn ngữ với header; drawer xem nhanh lặp trường của hàng grid.
3. Chốt định nghĩa baseline heap cho RES-01 (AC-18).
4. D-02 (reauth), D-03 (hợp đồng backend) trước khi nối API thật.

## Việc kỹ thuật còn treo

- Firefox (Playwright 1586) không khởi động được trên máy dev; Edge chưa chạy: `EAF_FIREFOX=1`, `EAF_EDGE=1`.
- Chưa có Chrome DevTools MCP trong phiên làm việc: Console/Network/Lighthouse mới được thay bằng Playwright và `pnpm perf`.
- Chưa thử screen reader và IME tiếng Nhật thật.
- Gõ vào form p95 ở CPU 4× = 50,6ms (mục tiêu 50ms); đo lại trên thiết bị D-05.
- Ảnh baseline Storybook `darwin` (200 file) chưa commit.
- `KeepAlive` dùng `UNSAFE_LocationContext` của react-router: kiểm lại khi nâng phiên bản.
