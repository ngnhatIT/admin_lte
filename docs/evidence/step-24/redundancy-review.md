# Rà soát R-01 … R-10 lần 2 (sau khi làm lại giao diện, spec §3.0)

Thay cho `docs/evidence/step-19/redundancy-review.md` cho các màn đã đổi. Đọc ảnh 1440×900 light trong thư mục này (login, settings, overview, user-detail) và ảnh ở `docs/evidence/step-21/` (chi tiết Products, tạo/sửa Product, Hồ sơ, Vai trò và quyền, Nhật ký). Chưa có canvas tham chiếu, nên đây vẫn là rà theo spec, không phải đối chiếu thiết kế.

| Màn | Kết luận | Ghi chú |
|---|---|---|
| Login | Đạt | Một thẻ, không trang trí; badge MOCK là bắt buộc (UX-15) |
| Overview | Đạt | Hai ô số liệu, "Hoạt động gần đây" (6 dòng, chỉ khi có `audit.read`), nút nhanh; vùng trống phía dưới để trống (R-10) |
| Users list / Products list | Đạt (như bước 19) | Ghi chú (a)(b)(c) ở bước 19 vẫn đúng |
| User detail / Product detail | Đạt | Mã chỉ ở dưới tiêu đề; ngày tạo/cập nhật gom vào mục "Lịch sử" ở cột chính, không thành card riêng |
| Tạo/sửa User, Product | Đạt | Chú giải `*` và gợi ý định dạng giữ theo R-09 |
| Hồ sơ của tôi | Đạt | Quyền nhóm theo tài nguyên; không có card thừa |
| Vai trò và quyền | Đạt | Ma trận chỉ đọc; dấu "(bạn)" mang nghĩa |
| Nhật ký hoạt động | Đạt | Cột mã tham chiếu ẩn mặc định (R-08) |
| Settings | **Đạt, lệch có chủ đích** | R-01: Giao diện và Ngôn ngữ có ở cả header và Settings. Chọn giữ: header là nút đổi nhanh (wireframe §2.1), Settings là nơi đặt đủ ba tùy chọn kèm mật độ bảng. Bỏ bên nào cũng làm mất một yêu cầu của spec |
| Drawer xem nhanh | Không còn | Đã gỡ khi làm lại giao diện (mục (f) của bước 19 đóng) |

## Lớp UI đã đọc lại bằng ảnh
404, hộp thoại xóa (SKU), hộp thoại guard, thanh tab: đạt R-01…R-10. Phát hiện và sửa một lỗi: guard gọi tab là "Sửa · u3" trong khi tab đã hiện tên (nay dùng cùng nhãn với tab). Hộp thoại reauth (`reauth-dialog.png`) đạt; ghi chú R-05: banner "Không lưu được" nằm sau hộp thoại cùng báo phiên hết hạn. Giữ vì banner là trạng thái của form còn lại sau khi đăng nhập lại, hộp thoại chỉ là bước chặn.

## Kết luận
Không còn mục R-01 nào bị bỏ ngỏ: một mục đóng vì xóa drawer, một mục chốt là lệch có chủ đích (Settings). AC-34 được coi là đạt theo checklist; AC-27 (đối chiếu canvas) vẫn BLOCKED vì chưa có canvas.
