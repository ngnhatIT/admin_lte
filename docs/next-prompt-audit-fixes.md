Sửa toàn bộ 4 đợt trong báo cáo rà soát EAF v2. Làm tuần tự từ đợt 1 đến đợt 4, không dừng lại hỏi giữa các đợt.

## Bối cảnh
- Code nằm ở worktree `/Users/bi/Documents/eaf-wt-v2`, nhánh `eaf-v2`. Luôn `cd` vào đó trước mỗi lệnh. Không làm trên `main`.
- Đọc trước, theo thứ tự:
  1. `CLAUDE.md` (của worktree): quy tắc dự án, đặc biệt §6.
  2. `docs/reviews/2026-12-20-ui-ux-rbac-audit.md`: báo cáo cần sửa. Mỗi mục có mã (P0-1…P0-8, R1–R5, U1–U10, S1–S6, A1–A4, P2), vị trí file:dòng, tình huống và hướng sửa.
  3. `docs/EAF-Specification-v1.3.md`: đọc các mục mà báo cáo trích.
  4. `docs/superpowers/plans/2026-12-20-eaf-v2-step-38.md`: quy tắc Đơn mua hàng PO-R01…R12.
  5. `docs/decisions.md` và `Roadmap.md`.
- Số dòng trong báo cáo tính tại commit `1a5e425`. Mở file ra kiểm lại trước khi sửa.
- Nếu `pnpm` không có trong PATH, xem `CLAUDE.md`/`Roadmap.md` để biết cách gọi.

## Ràng buộc bắt buộc
- **Không chạy test.** Không chạy `pnpm verify/test/e2e/build/typecheck/lint`, Storybook, Playwright hay đo hiệu năng, cho tới khi tôi yêu cầu (CLAUDE.md §6, vì máy yếu). Chạy `npx prettier --write` để định dạng thì được.
- **TDD không chạy:** với mỗi lỗi, viết test tái hiện lỗi trước (unit, `src/mocks/mocks.test.ts` hoặc E2E `tests/e2e/`), rồi mới sửa code. Không xóa hay sửa test cũ chỉ để cho qua. Test cũ nào đổi vì hành vi đổi thì ghi lý do vào commit.
- Mock MSW là hợp đồng backend: lỗ hổng phía mock phải sửa ở mock (biên tin cậy) và ở UI.
- Giữ các quy tắc trong CLAUDE.md:
  - Chỉ dùng semantic token, không HEX.
  - Không dùng localStorage cho token, draft hay dữ liệu nhạy cảm.
  - Không tự retry mutation có kết quả chưa rõ.
  - Không dùng `catch` rỗng nuốt lỗi.
  - Không thêm UI ngoài thiết kế.
  - Locale vi/ja/en phải đủ key.
- Với mỗi quyết định cần tới quy tắc nghiệp vụ, chọn phương án an toàn hơn và ghi một dòng `Đã chọn: X vì Y (đổi được sau)` vào `docs/decisions.md`. Đưa quyết định đó vào danh sách "cần chủ sản phẩm xác nhận" ở báo cáo cuối. Các quyết định đã biết là:
  - Quyền đổi vai trò (đề xuất `users.assign-role`, chỉ gán vai trò có tập quyền nằm trong quyền của người gán).
  - Người gửi duyệt Đơn mua hàng có bị tính vào tách nhiệm vụ không.
  - Báo cáo có còn lộ số đếm nhật ký cho người không có `audit.read` không.
  - Chính sách decimal khi xuất CSV.
  - Giả định CSRF (D-02).
  - Export qua endpoint server.
- Không merge, push hay force-push. Không xóa nhánh.
- Commit sau mỗi đợt, hoặc nhỏ hơn nếu hợp lý. Message bằng tiếng Việt, nêu mã mục đã sửa, kết thúc bằng dòng:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
- E2E sinh lại ảnh trong `docs/evidence/*`. Không commit các ảnh đó (`git checkout -- docs/evidence` nếu cần).

## Các đợt
1. **Đợt 1, bảo mật và báo thành công sai:** P0-1, P0-2, P0-8, R1, R2, P0-3, U5, U4.
2. **Đợt 2, chống gửi trùng và mất dữ liệu:** P0-4, P0-7, P0-6, P0-5, U1 (thêm version/ETag + If-Match + 412 cho Products, Roles, Đơn mua hàng; dùng lại khối xung đột của Users), U6, S1, S4.
   - P0-5: ít nhất phải sắp xếp `permKey`, và không dựng lại router khi chỉ quyền đổi. Kiểm quyền bằng guard trong route. Viết E2E xác nhận draft không mất khi quyền thay đổi.
3. **Đợt 3, trợ năng:** A1–A4, rồi các mục trợ năng ở P2 có tiêu chí WCAG.
4. **Đợt 4, phần còn lại:** R3–R5, U2, U3, U7–U10, S2, S3, S5, S6 và toàn bộ mục P2 trong báo cáo. Mục nào P2 quyết định không sửa thì ghi lý do.

Sau mỗi đợt, cập nhật vào báo cáo `docs/reviews/2026-12-20-ui-ux-rbac-audit.md` một cột/ghi chú trạng thái cho từng mục: đã sửa (commit), không sửa (lý do), hoặc cần xác nhận. Cập nhật thêm `Roadmap.md` (một dòng nhật ký cho mỗi đợt).

## Sau khi xong cả 4 đợt
- Cho một reviewer độc lập (subagent, model mạnh nhất) đọc lại toàn bộ diff từ `d3d425e` tới HEAD. Reviewer chỉ đọc, không chạy lệnh. Sửa các lỗi Critical/Important mà reviewer tìm ra, cũng theo cách viết test trước, chưa chạy.
- Báo cáo bằng tiếng Việt theo checklist CLAUDE.md §9:
  - Danh sách mục đã sửa, theo mã và commit.
  - Mục không sửa, kèm lý do.
  - Các dòng "Đã chọn" mới.
  - Danh sách cần chủ sản phẩm xác nhận.
  - Bảng cổng tự kiểm, ghi **CHƯA CHẠY** cho mọi cổng.
  - Đúng các lệnh tôi cần chạy:
    ```
    pnpm typecheck && pnpm lint && pnpm check:boundaries
    pnpm test
    pnpm build && pnpm build-storybook && pnpm e2e tests/e2e/stories.spec.ts --update-snapshots
    pnpm e2e
    ```
  - Kết thúc bằng khối TIẾN ĐỘ.
