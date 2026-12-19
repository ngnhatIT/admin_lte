# Đề xuất chốt baseline cho RES-01 / AC-18 (chờ duyệt)

**Trạng thái:** đề xuất, chưa áp dụng. Spec §8.4 và Phụ lục C là Class M nên cần người có thẩm quyền duyệt trước khi đổi chữ.

## Vấn đề
Spec §8.4 viết: heap sau 50 chu kỳ không vượt baseline (sau khởi động, trước chu kỳ đầu) quá 10%. Số đo (`docs/evidence/step-16/heap-50-cycles.json`, forced GC, Chromium headless):

| Mốc | Heap | Node DOM | Listener |
|---|---|---|---|
| Trước chu kỳ đầu | 7,90 MB | 1.122 | 1.862 |
| Sau 30 chu kỳ làm nóng | 13,10 MB | 1.461 | 2.325 |
| Sau 50 chu kỳ | tăng thêm khoảng 4–8% so với mốc làm nóng | 1.461 (phẳng) | 2.407 (phẳng) |

Heap lệch +66% so với mốc "trước chu kỳ đầu" vì lần mở đầu tiên nạp chunk lazy của route, form và dữ liệu, và JIT chạy. Đó là chi phí một lần, không phải rò rỉ: node DOM và listener không tăng theo số chu kỳ. Theo chữ hiện tại AC-18 FAIL dù không có dấu hiệu rò.

## Đề xuất
Giữ ngưỡng 10% và hai điều kiện "không tăng tuyến tính", chỉ đổi mốc baseline thành **sau N chu kỳ làm nóng (N = 30)**: heap sau chu kỳ 80 không vượt heap sau chu kỳ 30 quá 10%, node DOM và listener không tăng quá 5% và không tăng đơn điệu qua các mốc đo.

Vì sao hợp lý: chu kỳ làm nóng nạp hết code lazy; từ đó mọi tăng trưởng mới đều là tài nguyên không được giải phóng, đúng thứ RES-01 muốn bắt. Với số đo hiện có đề xuất này PASS (+4–8%).

## Việc cần làm sau khi duyệt
1. Sửa đoạn "Tiêu chí rò rỉ tài nguyên (RES-01)" ở §8.4 và dòng AC-18 trong spec.
2. Đổi ngưỡng trong `tests/e2e/resilience.spec.ts` cho khớp (hiện đã đo theo mốc sau làm nóng).
3. Đổi AC-18 trong `docs/handover-mvp.md` từ FAIL sang PASS, ghi số đo.

## Lựa chọn khác
- Giữ nguyên chữ spec và chấp nhận FAIL: baseline chặt hơn nhưng sẽ luôn trượt vì chi phí nạp lần đầu.
- Đo bằng heap snapshot so sánh số đối tượng theo class thay cho tổng heap: chính xác hơn, tốn công hơn, cần công cụ DevTools mà phiên này chưa có.
