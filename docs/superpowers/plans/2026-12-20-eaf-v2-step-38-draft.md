# EAF v2 — Bước 38 (phần Nháp): Đơn mua hàng

> Người dùng yêu cầu "tiếp tục toàn bộ, đừng hỏi". Quy tắc nghiệp vụ PO vẫn chưa có, CLAUDE.md §3/§10 cấm tự bịa,
> nên chỉ làm phần **không phụ thuộc** quy tắc. Chưa chạy test (CLAUDE.md §6).

## Đã làm
- `/purchase-orders`: danh sách (DataGrid, tìm theo mã/nhà cung cấp), chi tiết (đầu đơn, bảng dòng hàng, hoạt động), tạo/sửa master-detail.
- Dòng hàng: SKU + số lượng nguyên ≥ 1; SKU không trùng; 1–50 dòng. Server tra tên/đơn vị từ SKU lúc đọc; sản phẩm đã xóa → "Sản phẩm không còn tồn tại".
- Quyền mock `purchaseOrders.read/create/update` cho Administrator và Manager. Tìm kiếm toàn cục có nhóm Đơn mua hàng.

## Chưa làm (bị chặn, cần người dùng chốt)
- Trạng thái ngoài Nháp và chuyển trạng thái (gửi duyệt, duyệt, từ chối, hủy…), ai duyệt, hạn mức duyệt.
- Đơn giá, thành tiền, thuế, làm tròn (D-09). Vì vậy đơn chưa có tiền.
- Xóa đơn (phụ thuộc trạng thái nào được xóa).
- Yêu thích/Gần đây cho đơn (đường dẫn `/purchase-orders` khác tên loại; cần mở rộng `shortcutPath`).
- Bảng "Đơn mua hàng mới nhất" trên Tổng quan.

## Lệnh kiểm tra
`pnpm typecheck && pnpm lint && pnpm check:boundaries && pnpm test && pnpm build && pnpm e2e tests/e2e/purchase-orders.spec.ts`
