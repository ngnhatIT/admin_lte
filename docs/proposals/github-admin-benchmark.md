# So sánh với admin template trên GitHub (2026-12-19)

Đã xem: satnaing/shadcn-admin (MIT, 17k★, cập nhật 2026-12-17). Chỉ liệt kê tên tệp và README, chưa chạy thử. Chưa xem sâu: refinedev/refine, marmelab/react-admin, coreui-free-react-admin-template (các repo MIT, nhiều sao).

| Mẫu của shadcn-admin | EAF hiện tại | Kết luận |
|---|---|---|
| Data table: ẩn/hiện cột, bulk actions, faceted filter, phân trang | Có (DG-07/08, `prefs.ts`, bulk Users, lọc URL) | Không cần làm |
| Confirm dialog, long-text (cắt chữ + tooltip) | Có `AlertDialog`; ô grid có `truncate` | Không cần làm |
| Dialog thêm/sửa/xóa theo từng tính năng | EAF dùng trang + tab + dirty guard, đủ hơn | Không cần làm |
| Command menu (Ctrl+K) | Chưa có | P1 trong spec, chờ yêu cầu |
| Navigation progress bar | Chưa có | Không có trong thiết kế (UX-17); không thêm |
| RTL, font/layout provider | Chưa có | Spec không yêu cầu; không thêm |

**Kết quả:** chưa có thay đổi code nào đáng làm. Phần lớn mẫu của shadcn-admin dự án đã có, phần còn lại nằm ngoài P0 hoặc ngoài thiết kế.
Chưa xác minh bằng đọc mã nguồn shadcn-admin; bảng trên dựa vào tên tệp và README.
