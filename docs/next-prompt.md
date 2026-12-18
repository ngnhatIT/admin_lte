# Prompt cho lượt làm việc tiếp theo

**Trạng thái:** Bước 01–14 xong (xem `Roadmap.md`, mục "Nhật ký tiến độ"). Mã nguồn đã push lên
`https://github.com/ngnhatIT/admin_lte.git` (nhánh `main`).

**Prompt lượt sau (dán nguyên văn):**

```text
Làm Bước 15
```

Tương đương prompt trong Roadmap: `Thực hiện Bước 15: đồng bộ đa cửa sổ, đổi quyền, hết hạn session.`
Phạm vi Bước 15 (Roadmap): WS-13, WS-15, PC-05, PC-12, FM-20; xong khi AC-12, AC-25 (và các AC liên quan trong Roadmap).

## Đọc trước khi làm
- `CLAUDE.md` (quy tắc làm việc), `Roadmap.md` (bước kế tiếp), `docs/decisions.md` (các dòng "Đã chọn (B14)").
- Workspace: `src/foundation/shell/workspace/` (`useWorkspace`, `KeepAlive`, `dirty.tsx`, `GuardDialog`). `purgeAll()` ở `src/foundation/platform/auth/purge.ts` là điểm dọn state khi logout/mất quyền; metadata tab nằm ở `sessionStorage['eaf.workspace']` và đã tự xóa khi purge.

## Việc còn treo từ Bước 14 (xử lý khi tiện)
- Unit test `AppShell.test.tsx` đôi lúc quá 1 giây khi cả bộ chạy song song (không đổi hành vi).
- `KeepAlive` dùng `UNSAFE_LocationContext` của react-router: kiểm lại khi nâng phiên bản.
- Chưa có canvas "EAF Users screens" nên chưa đối chiếu thiết kế ở các Bước 09, 11, 12, 13, 14.
- Chưa kiểm IME tiếng Nhật thật (Bước 17), chưa chạy E2E trên Firefox/WebKit.
