# Rà soát checklist chống dư thừa R-01 … R-10 (UX-17, AC-27, AC-34)

Phương pháp: chụp từng màn ở 1440×900 (Chromium, light), đọc ảnh theo từng mục R. "Có" nghĩa là phát hiện vi phạm. Chưa có canvas tham chiếu (Bước 09 đến nay vẫn chưa có), nên đây là rà soát theo spec, không phải đối chiếu với thiết kế.
Ảnh đã xem: Overview, Users list, User detail, User edit, User create, Products list, Settings, Drawer xem nhanh, Forbidden. Màn chưa được xem lại bằng ảnh trong lần rà này được ghi rõ ở cuối.

## Kết quả theo màn

| Màn | R-01 | R-02 | R-03 | R-04 | R-05 | R-06 | R-07 | R-08 | R-09 | R-10 | Kết luận |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Overview | Không | Không | Không | Không | Không | Không | Không | n/a | Không | Không | Đạt |
| Users list | Không (a) | Không | Không | Không | Không | Không (b) | Không | Không (c) | Không | Không | Đạt, có ghi chú |
| User detail | **Có → đã sửa** | **Có → đã sửa** | Không | Không | Không | Không | Không | n/a | Không | Không | Đạt sau sửa |
| User edit / create / duplicate | Không | Không | Không | Không | Không | Không | Không | n/a | Không (d) | Không | Đạt |
| Products list | Không (a) | Không | Không | Không | Không | Không (b) | Không | Không (c) | Không | Không | Đạt, có ghi chú |
| Drawer xem nhanh | **Có (f)** | Không | Không | Không | Không | Không | Không | n/a | Không | Không | Còn 1 lỗi có chủ đích, chờ chốt |
| Forbidden | Không | Không | Không | Không | Không | Không | Không | n/a | Không | Không | Đạt |
| Settings | **Có (e)** | Không | Không | Không | Không | Không | Không | n/a | Không | Không | Còn 1 lỗi có chủ đích, chờ chốt |

## Lỗi đã sửa

- **User detail, R-01**: tên và mã xuất hiện hai lần (tiêu đề + hai dòng đầu của bảng chi tiết). Đã bỏ hai dòng "Mã" và "Họ tên" khỏi bảng; tiêu đề giữ tên, dòng phụ giữ mã.
- **User detail, R-02**: "Ngày tạo" và "Cập nhật lần cuối" chiếm hai dòng bảng chỉ để chứa metadata. Đã gom thành một dòng phụ dưới tiêu đề ("Tạo … · Cập nhật …"), khóa i18n `detail.meta` cho vi/ja/en.
- Test E2E `users-crud.spec` đọc mã và tên từ tiêu đề thay vì từ dòng bảng đã bỏ. Hành vi kiểm không đổi (mã và tên vẫn hiển thị đúng sau tạo/sửa).

## Ghi chú và lệch có chủ đích

- (a) Tên trang lặp ở breadcrumb, tab, mục sidebar và `<h1>`. Đây là bốn vai trò điều hướng khác nhau theo wireframe §2.1 (breadcrumb, workspace tab, sidebar) cộng với tiêu đề trang cho accessibility; không coi là R-01.
- (b) Ô "Mật độ hàng" luôn hiện trên toolbar grid dù ít dùng (R-06). Giữ vì spec §4 liệt kê density trong grid Standard (P0) và PC-19; chưa có canvas cho thấy vị trí khác. Đề xuất cho vòng thiết kế: chuyển vào popover "Cột hiển thị".
- (c) Grid chỉ hiện cột đối chiếu/lọc; chưa kiểm cột nào thừa với nghiệp vụ thật (không có người dùng nghiệp vụ).
- (d) Dòng "Trường có dấu * là bắt buộc." và gợi ý "Tối đa 3 chữ số thập phân." được giữ: dấu * cần chú giải, còn gợi ý là ràng buộc định dạng không hiển nhiên (R-09 cho phép).
- (e) **Settings, R-01 = Có, giữ có chủ đích.** Giao diện (theme) và Ngôn ngữ có cả ở header lẫn trang Cài đặt. Roadmap Bước 12 yêu cầu module `settings` chứa theme, ngôn ngữ và density; header theo wireframe có Language/Theme. Chưa chốt được bên nào bỏ. **Cần quyết định thiết kế**: nếu header là nơi duy nhất, Settings chỉ còn density mặc định (một mục) và nên bỏ cả trang.

- (f) **Drawer xem nhanh, R-01 = Có, giữ có chủ đích.** Mọi trường trong drawer (mã, họ tên, email, vai trò, trạng thái, phòng ban) đã hiện ở hàng của grid ngay phía sau; chỉ "Hạn mức" bị bỏ. Drawer xem nhanh là yêu cầu của Roadmap Bước 14 và chưa có canvas để biết nó cần chứa gì thêm. **Cần quyết định thiết kế**: đưa vào drawer các trường không có trên grid (ngày sinh, ngày tạo/cập nhật) hoặc bỏ drawer xem nhanh và giữ drawer sửa nhanh.

## Chưa rà bằng ảnh

Login, 404, Drawer sửa nhanh, hộp thoại guard/xóa/reauth, thanh tab. Các màn này đã được axe quét và chụp ở các bước trước nhưng chưa được đọc lại theo R-01 … R-10 trong lần này.

## Kết luận AC-27 / AC-34

**Chưa đạt trọn vẹn**: hai mục R-01 còn "Có" có chủ đích (e, f) vì cần quyết định thiết kế mà spec và Roadmap chưa chốt, và còn năm màn/lớp UI chưa được đọc lại bằng ảnh. Các lỗi còn lại đã sửa. Không có canvas tham chiếu nên không thể nói "nhất quán với thiết kế".
