# Roadmap — EAF (giai đoạn UI + luồng trên mock)

Kế hoạch 20 bước, ánh xạ vào 6 giai đoạn của spec §10. Phạm vi: mọi chức năng P0 của spec §1.3, chạy trên dữ liệu mock; chưa nối API thật, chưa có backend. Cách làm và cổng tự kiểm theo `CLAUDE.md`.

Trạng thái: `Chưa làm` · `Đang làm` · `Xong` (chỉ khi có bằng chứng theo CLAUDE.md §6) · `Bị chặn`.

## Tổng quan

| Bước | Tên | Giai đoạn spec | AC chính | Trạng thái |
|---|---|---|---|---|
| 01 | Khởi tạo repo và cổng kiểm tra | 1 Walking skeleton | — | Xong |
| 02 | Token, theme light/dark | 1 | AC-14 (một phần) | Xong |
| 03 | Component P0 nền tảng | 1 | AC-16 (một phần), AC-30 | Xong |
| 04 | Lớp mock: MSW, fixture, adapter | 1 | AC-32 | Xong |
| 05 | Shell, registry, i18n | 1 | AC-17, AC-29 | Xong |
| 06 | Đăng nhập và session (mock) | 2 Standard administration | AC-12 (một phần) | Xong |
| 07 | Phân quyền và Forbidden | 2 | AC-02 (mock) | Xong |
| 08 | Grid core profile Standard | 2 | AC-03, AC-04, AC-05, AC-35 | Xong |
| 09 | Users — danh sách | 2 | AC-03, AC-05, AC-06 | Xong (chờ canvas để đối chiếu) |
| 10 | Form core và vòng đời | 2 | AC-07, AC-08, AC-09 | Xong |
| 11 | Users — chi tiết, tạo, sửa, nhân bản, xóa | 2 | AC-06 … AC-09 | Xong (chờ canvas để đối chiếu) |
| 12 | Product list, Settings, Overview | 2 | AC-17 (module thứ hai) | Xong (chờ canvas để đối chiếu) |
| 13 | Workspace tabs và deep link | 3 Hybrid workspace | AC-01, AC-26 | Xong (chờ canvas để đối chiếu) |
| 14 | Dirty guard, drawer, khôi phục an toàn | 3 | AC-10, AC-11 | Xong (chờ canvas để đối chiếu) |
| 15 | Đồng bộ đa cửa sổ, đổi quyền, hết hạn session | 3 | AC-12, AC-25, AC-28 | Xong (mock) |
| 16 | Race, cô lập lỗi, dọn tài nguyên | 3 | AC-04, AC-13, AC-18 | Xong; AC-18 chưa đạt theo chữ §8.4 |
| 17 | Accessibility, bàn phím, IME | 4 MVP hardening | AC-15, AC-16, AC-30, AC-33 | Xong (chưa thử screen reader/IME thật) |
| 18 | Responsive và browser matrix | 4 | AC-29, COMP-01 | Xong trên Chromium + WebKit; Firefox/Edge BLOCKED |
| 19 | Hiệu năng và rà soát chống dư thừa | 4 | AC-27, AC-31, AC-34, PERF-01 | Xong phần đo; AC-27 BLOCKED, AC-34 chưa đạt |
| 20 | Bàn giao MVP trên mock | 4 | Mọi AC P0 áp dụng được trên mock | Xong; còn các mục chưa đạt ở `docs/handover-mvp.md` |

Sau bước 20: giai đoạn 5 (P1) và 6 (P2) chỉ bắt đầu khi được yêu cầu và khi D-02, D-03 đã chốt.

## Prompt chung

Mỗi bước dùng prompt dạng:

```text
Thực hiện Bước NN trong Roadmap.md, tuân thủ CLAUDE.md. Đọc các mục spec được nêu trong bước trước khi làm.
Kết thúc bằng checklist và khối TIẾN ĐỘ theo CLAUDE.md §9.
```

Prompt riêng của từng bước ở dưới chỉ bổ sung phần đặc thù.

---

## Giai đoạn 1 — Walking skeleton

### Bước 01 — Khởi tạo repo và cổng kiểm tra
- **Spec:** §7.1, §7.2, §7.4, MAINT-01.
- **Đầu ra:** cấu trúc thư mục theo §7.1; TypeScript strict; ESLint + Prettier; kiểm tra ranh giới module (`check:boundaries`); Vitest; Playwright + axe; script `typecheck`, `lint`, `test`, `build`, `e2e`, `preview`; `docs/decisions.md`; CI cục bộ bằng một lệnh `pnpm verify`.
- **Xong khi:** `pnpm verify` chạy được và pass trên repo rỗng; một E2E mẫu mở trang trắng, Console 0 lỗi.
- **Sub-agent:** không (agent chính làm, vì toàn file dùng chung).
- **Prompt:** `Thực hiện Bước 01 trong Roadmap.md theo CLAUDE.md: khởi tạo repo, công cụ và lệnh pnpm verify.`

### Bước 02 — Token, theme light/dark
- **Spec:** §3.1, DS-01, DS-12, DS-14; design system `tokens.json`.
- **Đầu ra:** script sinh CSS variables từ `tokens.json`; Tailwind theme đọc variables; chuyển theme light/dark/system lưu ở preferences; focus ring toàn cục; script kiểm contrast chạy trong `pnpm verify`.
- **Xong khi:** đổi theme không reload; script contrast pass; không có HEX trong `src/modules/**` (lint rule).
- **Sub-agent:** không.
- **Prompt:** `Thực hiện Bước 02: sinh theme từ tokens.json, thêm kiểm contrast vào pnpm verify.`

### Bước 03 — Component P0 nền tảng
- **Spec:** §3.2, DS-04 … DS-13, UX-01 … UX-09, UX-16.
- **Đầu ra:** Button, IconButton, Input, Textarea, Select, Checkbox, Radio, Switch, Field (label/helper/error), StatusBadge, Alert, OutcomeBanner, Dialog, AlertDialog, Drawer, Toast, Skeleton, Spinner, EmptyState, ErrorState, MockBadge; story cho từng trạng thái.
- **Xong khi:** mỗi component có story đủ trạng thái, test bàn phím, axe 0 lỗi serious; visual snapshot ≤0,1%.
- **Sub-agent:** 3 agent song song — (a) action + input, (b) feedback + display, (c) overlay. File được sửa: `src/foundation/ui/<nhóm>/**`.
- **Prompt:** `Thực hiện Bước 03: dựng component P0 theo design system, chia 3 sub-agent theo nhóm như Roadmap.`

### Bước 04 — Lớp mock: MSW, fixture, adapter
- **Spec:** §6.4, PC-22, PC-23, UX-15; CLAUDE.md §4.1.
- **Đầu ra:** API client (timeout, cancellation, correlation ID, chuẩn hóa lỗi); MSW handler; fixture có ca khó; công tắc mô phỏng trễ, lỗi 4xx/5xx, timeout sau commit; MockBadge trong header; tiền tố `[MOCK]` ở tiêu đề trang.
- **Xong khi:** có thể bật từng loại lỗi qua query/dev panel; Network chỉ có lỗi khi bật mô phỏng.
- **Sub-agent:** không.
- **Prompt:** `Thực hiện Bước 04: API client, MSW, fixture và công tắc mô phỏng lỗi.`

### Bước 05 — Shell, registry, i18n
- **Spec:** §2.1, SH-01 … SH-06, PC-14 … PC-17, PC-21, UX-07, UX-13.
- **Đầu ra:** AppShell (sidebar từ registry, header, breadcrumb); manifest module; i18next VI/JA/EN với namespace theo module; định dạng ngày/số/tiền theo §2.2.3; trang Overview trống có empty state.
- **Xong khi:** thêm một manifest mẫu thì menu và route xuất hiện mà không sửa shell (AC-17); đổi ngôn ngữ không vỡ layout (AC-29).
- **Sub-agent:** 2 — (a) shell + registry, (b) i18n + formatter.
- **Prompt:** `Thực hiện Bước 05: shell, registry module và i18n VI/JA/EN.`

## Giai đoạn 2 — Standard administration

### Bước 06 — Đăng nhập và session (mock)
- **Spec:** §6.1, §6.2, PC-03 … PC-08.
- **Đầu ra:** auth adapter mock; trang đăng nhập; trạng thái session; bootstrap theo thứ tự §6.1; đăng xuất purge state; 4 tài khoản thử.
- **Xong khi:** đăng nhập/đăng xuất bằng 4 vai trò; không tải dữ liệu protected trước khi có session.
- **Sub-agent:** không.
- **Prompt:** `Thực hiện Bước 06: auth adapter mock, trang đăng nhập và bootstrap.`

### Bước 07 — Phân quyền và Forbidden
- **Spec:** PC-09 … PC-12, PC-17.
- **Đầu ra:** authorization context; ẩn/disable kèm lý do/read-only theo PC-10; trang Forbidden; guard route.
- **Xong khi:** Viewer không thấy nút tạo/sửa/xóa; mở thẳng URL sửa → Forbidden (AC-02 trên mock).
- **Sub-agent:** không.
- **Prompt:** `Thực hiện Bước 07: phân quyền theo resource.action và trang Forbidden.`

### Bước 08 — Grid core profile Standard
- **Spec:** §4.1 … §4.4, DG-01 … DG-15, SH-06.
- **Đầu ra:** DataGrid server-side: search (debounce + IME), filter, sort, phân trang offset, selection theo ID qua trang, bulk bar, column visibility, density, sticky header; đủ trạng thái loading/empty/no results/error.
- **Xong khi:** AC-03, AC-04, AC-05, AC-35 pass trên fixture 1.204 bản ghi.
- **Sub-agent:** 2 — (a) query/pagination/selection, (b) hiển thị/cột/density/trạng thái.
- **Prompt:** `Thực hiện Bước 08: DataGrid profile Standard, chia 2 sub-agent như Roadmap.`

### Bước 09 — Users: danh sách
- **Spec:** màn tham chiếu "Người dùng — danh sách"; DG-10, DG-14, UX-17.
- **Đầu ra:** module `users` với manifest, route `/users`, màn danh sách bám thiết kế, bulk khóa/xóa có xác nhận.
- **Xong khi:** đối chiếu thiết kế đạt ở 3 kích thước × 2 theme; AC-06 cho cột mã.
- **Sub-agent:** không (phụ thuộc chặt bước 08).
- **Prompt:** `Thực hiện Bước 09: màn danh sách Users bám canvas tham chiếu.`

### Bước 10 — Form core và vòng đời
- **Spec:** §5.1 … §5.6, FM-01 … FM-25, UX-05, UX-10 … UX-12.
- **Đầu ra:** form core (RHF + Zod), field contract, map lỗi server theo path, error summary, vòng đời có Submit failed / Conflict / Unknown outcome, chặn submit trùng, mapping DTO.
- **Xong khi:** AC-07, AC-08, AC-09 pass bằng công tắc lỗi ở bước 04.
- **Sub-agent:** không.
- **Prompt:** `Thực hiện Bước 10: form core và vòng đời, gồm unknown outcome.`

### Bước 11 — Users: chi tiết, tạo, sửa, nhân bản, xóa
- **Spec:** màn tham chiếu "Người dùng — sửa"; route §2.3; FM-03, FM-13, FM-19.
- **Đầu ra:** `/users/:id`, `/users/new`, `/users/new?from=:id`, `/users/:id/edit`; dialog xóa; giá trị tham chiếu không còn trong options (FM-13).
- **Xong khi:** đủ luồng tạo → xem → sửa → nhân bản → xóa trên mock; đối chiếu thiết kế đạt.
- **Sub-agent:** 2 — (a) detail + edit + duplicate, (b) create + delete. File: `src/modules/users/features/<tên>/**`.
- **Prompt:** `Thực hiện Bước 11: các màn chi tiết, tạo, sửa, nhân bản, xóa của Users.`

### Bước 12 — Product list, Settings, Overview
- **Spec:** §1.3 Reference P0, SCALE-01.
- **Đầu ra:** module `products` (danh sách) và `settings` (theme, ngôn ngữ, density) thêm chỉ bằng manifest; Overview có số liệu mock và link nhanh.
- **Xong khi:** hai module mới không sửa file shell (AC-17); qua checklist chống dư thừa.
- **Sub-agent:** 3 — products, settings, overview.
- **Prompt:** `Thực hiện Bước 12: Products, Settings, Overview bằng 3 sub-agent.`

## Giai đoạn 3 — Hybrid workspace

### Bước 13 — Workspace tabs và deep link
- **Spec:** §2.3, WS-01 … WS-08.
- **Đầu ra:** tab registry trên router; identity; giới hạn 12 tab + Overview; deep link vào tab sẵn có (WS-03).
- **Xong khi:** AC-01, AC-26.
- **Prompt:** `Thực hiện Bước 13: workspace tabs và deep link.`

### Bước 14 — Dirty guard, drawer, khôi phục an toàn
- **Spec:** WS-05, WS-06, WS-10 … WS-12, UX-01, UX-02, FM-19.
- **Đầu ra:** dirty guard cho đóng tab, Back/Forward, Escape; tab dirty luôn mounted; drawer quick view/edit; khôi phục metadata an toàn sau refresh.
- **Xong khi:** AC-10, AC-11.
- **Prompt:** `Thực hiện Bước 14: dirty guard, drawer và khôi phục workspace.`

### Bước 15 — Đồng bộ đa cửa sổ, đổi quyền, hết hạn session
- **Spec:** WS-13, WS-15, PC-05, PC-12, FM-20.
- **Đầu ra:** BroadcastChannel; revalidate quyền theo PC-12; reauth không rời trang trên mock.
- **Xong khi:** AC-12, AC-25, AC-28 (trên mock).
- **Prompt:** `Thực hiện Bước 15: đồng bộ đa cửa sổ, đổi quyền và hết hạn session.`

### Bước 16 — Race, cô lập lỗi, dọn tài nguyên
- **Spec:** REL-01, REL-02, RES-01, §8.4.
- **Đầu ra:** test race response trễ; error boundary widget; profiling 50 chu kỳ mở/sửa/đóng tab.
- **Xong khi:** AC-04, AC-13, AC-18 với số đo heap đính kèm.
- **Prompt:** `Thực hiện Bước 16: race, cô lập lỗi và kiểm rò rỉ tài nguyên.`

## Giai đoạn 4 — MVP hardening

### Bước 17 — Accessibility, bàn phím, IME
- **Spec:** §8.3, A11Y-01, UX-14, FM-07, DG-04.
- **Đầu ra:** rà toàn app bằng bàn phím và screen reader; IME tiếng Nhật ở form và search; phím tắt §2.2.4.
- **Xong khi:** AC-15, AC-16, AC-30, AC-33; axe 0 serious/critical trên mọi màn.
- **Prompt:** `Thực hiện Bước 17: rà accessibility, bàn phím và IME toàn app.`

### Bước 18 — Responsive và browser matrix
- **Spec:** §2.1, §8.3, COMP-01, UX-07.
- **Đầu ra:** sửa layout tablet/mobile; chạy E2E trên Chrome, Edge, Firefox, Safari (WebKit).
- **Xong khi:** AC-29; luồng cơ bản chạy trên mobile; trình duyệt chính pass toàn bộ.
- **Prompt:** `Thực hiện Bước 18: responsive và chạy E2E trên các trình duyệt.`

### Bước 19 — Hiệu năng và rà soát chống dư thừa
- **Spec:** §8.4, PERF-01, UX-08, UX-17, §2.2.5.
- **Đầu ra:** baseline hiệu năng theo phương pháp §8.4 (ghi rõ là lab, chưa phải thiết bị chốt D-05); rà checklist R-01 … R-10 cho từng màn và sửa.
- **Xong khi:** AC-27, AC-31, AC-34; báo cáo số đo kèm phương pháp.
- **Prompt:** `Thực hiện Bước 19: đo hiệu năng baseline và rà checklist chống dư thừa từng màn.`

### Bước 20 — Bàn giao MVP trên mock
- **Spec:** §9.1, §10.
- **Đầu ra:** chạy `pnpm verify` toàn bộ; bảng chức năng P0 ↔ màn hình ↔ luồng ↔ AC với trạng thái PASS/FAIL/BLOCKED/N/A; README cách chạy; link chạy thử + tài khoản thử; danh sách phụ thuộc D-xx còn mở trước khi nối API thật.
- **Xong khi:** mọi AC P0 áp dụng được trên mock có evidence; phần không áp dụng ghi rõ lý do (ví dụ cần backend thật).
- **Prompt:** `Thực hiện Bước 20: kiểm toàn bộ và bàn giao MVP trên mock.`


## Giai đoạn 7 — EAF v2 (nhận diện kiểu AdminLTE, spec v1.4)

Thiết kế: `docs/superpowers/specs/2026-12-20-eaf-v2-adminlte-redesign-design.md`. Kế hoạch bước 32–34: `docs/superpowers/plans/2026-12-20-eaf-v2-wave-1-2.md`. Bước 35–38 có kế hoạch riêng sau khi người dùng duyệt phần nhìn ở bước 34.

| Bước | Tên | Trạng thái |
|---|---|---|
| 32 | Spec v1.4, token V2, component V2 | Xong |
| 33 | Shell v2 (sidebar, header, breadcrumb, footer) | Xong |
| 34 | Tổng quan v2 + điểm dừng duyệt phần nhìn | Code xong; chưa chạy `pnpm verify` và chưa chụp bộ ảnh duyệt (chờ người dùng cho chạy) |
| 35 | Làm lại các màn còn lại + Đăng nhập/Quên mật khẩu/500/bảo trì | Code xong; chưa chạy test (chờ người dùng cho chạy) |
| 36 | Thông báo, tìm kiếm toàn cục, yêu thích/gần đây | Code xong; chưa chạy test (chờ người dùng cho chạy) |
| 37 | Báo cáo, Hồ sơ v2 | Code xong; chưa chạy test (chờ người dùng cho chạy) |
| 38 | Đơn mua hàng | Code xong theo quy tắc PO-R01…R12 do Claude chốt theo ủy quyền (đổi được); chưa chạy test |

| 39 | Spec v1.5 và hoàn thiện MVP (41 mục UI/UX, nhân bản sản phẩm, export/saved views cho Products và PO, nhật ký lọc + xuất) | Code xong trên nhánh `mvp-polish`; chưa chạy cổng nào (chờ người dùng cho chạy) |

- **Prompt bước 32–34:** `Thực thi docs/superpowers/plans/2026-12-20-eaf-v2-wave-1-2.md theo CLAUDE.md.`
- **Prompt bước 35:** `Viết kế hoạch và thực hiện Bước 35 theo bản thiết kế EAF v2 §5.4, bám ảnh đã duyệt ở docs/evidence/step-34/.`
- **Prompt bước 36:** `Viết kế hoạch và thực hiện Bước 36 theo bản thiết kế EAF v2 §5.5 (thông báo, tìm kiếm, yêu thích/gần đây).`
- **Prompt bước 37:** `Viết kế hoạch và thực hiện Bước 37 theo bản thiết kế EAF v2 §5.5 (Báo cáo, Hồ sơ v2).`

---

## Nhật ký tiến độ

| Ngày | Bước | Kết quả | Link chạy thử | Ghi chú |
|---|---|---|---|---|
| 2026-12-18 | 01 | `pnpm verify` pass (typecheck, lint, boundaries, 1 unit test, build 68 KiB gzip, 1 E2E axe + console 0 lỗi) | chưa có (app trắng) | TS ~6.0, xem docs/decisions.md |
| 2026-12-18 | 02 | `pnpm verify` pass (43 token x 2 theme, contrast 48 cặp 0 lỗi, 3 unit, 3 E2E, JS 68,4 KiB gzip) | chưa có (app trắng) | tokens.json dựng từ spec §3.1 |
| 2026-12-18 | 03 | `pnpm verify` pass (21 component, 82 story x light/dark: axe 0 serious/critical + snapshot lần 2 ổn định; 70 unit test; JS 68,4 KiB gzip) | chưa có (chỉ Storybook: `pnpm storybook`) | 3 sub-agent; chưa có hover/pressed snapshot, Dialog/Drawer chưa có animation |
| 2026-12-18 | 04 | `pnpm verify` pass (79 unit, 169 E2E; entry JS 69 KiB gzip + chunk MSW 161 KiB) | chưa có màn hình (API qua fetch trong E2E) | AC-32: badge + [MOCK] xong, watermark export chờ tính năng export (P1) |
| 2026-12-18 | 05 | `pnpm verify` pass (135 unit, 209 E2E gồm shell 3 kích thước x 2 theme, AC-29, AC-35; axe 0 serious/critical; entry JS 142,5 KiB gzip) | `pnpm preview` (shell + Overview rỗng) | 2 sub-agent; chưa đối chiếu canvas tham chiếu (chưa có); lệch Intl vs §2.2.3 ghi ở decisions |
| 2026-12-18 | 06 | `pnpm verify` pass (144 unit, 217 E2E; 4 vai trò đăng nhập/đăng xuất; không gọi API protected trước session; entry JS 145,7 KiB gzip) | `pnpm preview` · admin@eaf-demo.vn / demo | AC-12 reauth ở Bước 15 |
| 2026-12-18 | 07 | `pnpm verify` pass (153 unit, 218 E2E) | `pnpm preview` | AC-02 phần UI (nút ẩn, Forbidden trên URL thật) hoàn tất ở Bước 09/11; hiện chứng minh bằng test registry/Authorized/403 mock |
| 2026-12-18 | 08 | `pnpm verify` pass (175 unit gồm AC-03/04/05, DG-04/06/11, preferences; 232 E2E gồm grid.spec: AC-03, AC-05, AC-15 phần search, AC-35 ở 1280/1920/2560; 4 story DataGrid × light/dark axe 0 serious/critical + snapshot ổn định lần 2; entry JS 147,6 KiB gzip) | Storybook: `pnpm storybook` → Foundation/Enterprise/DataGrid (fixture 1.204 bản ghi) | Chưa có màn tham chiếu để đối chiếu (Bước 09); IME thật chưa thử tay; AC-04 chứng minh bằng unit test race, không có E2E |
| 2026-12-18 | 09 | `pnpm verify` pass (175 unit, 245 E2E gồm users-list.spec 13 ca: AC-06, Viewer không thấy tạo/khóa/xóa, Manager khóa không xóa, bulk partial, xóa gõ XÓA, unknown outcome không gửi lại, lọc; 3 kích thước × 2 theme axe 0 serious/critical, console 0 lỗi, không tràn ngang; initial JS ≈177 KiB gzip, route Users 9,7 KiB) | `pnpm preview` → /users · admin@eaf-demo.vn / demo (viewer@eaf-demo.vn để xem chế độ chỉ đọc) | Ảnh ở `docs/evidence/step-09/`. Chưa đối chiếu canvas (chưa có). Nút Thêm/link họ tên chờ Bước 11. |
| 2026-12-18 | 10 | `pnpm verify` pass (183 unit gồm 5 ca tích hợp AC-07/08/09 + FM-09 + lỗi mức form; 245 E2E; initial JS không đổi vì form core chưa vào route) | chưa có màn (form Users ở Bước 11) | AC-07/08/09 chứng minh ở mức tích hợp jsdom + MSW, chưa có E2E trình duyệt; chưa có field number/money/date và async validation |
| 2026-12-18 | 11 | `pnpm verify` pass (188 unit, 273 E2E gồm users-crud.spec 28 ca: luồng tạo → xem → sửa → nhân bản → xóa, AC-06/07/08/09 trên form thật, FM-13, 2 kịch bản conflict, xóa unknown outcome, not found, AC-02 Viewer/Operator/Manager + Forbidden trên URL; 3 trang × 3 kích thước × 2 theme axe 0 serious/critical, console 0 lỗi, không tràn ngang) | `pnpm preview` → /users/u1 · admin@eaf-demo.vn / demo | Ảnh ở `docs/evidence/step-11/`. Chưa đối chiếu canvas (chưa có). Dirty guard ở Bước 14. |
| 2026-12-18 | 12 | `pnpm verify` pass (190 unit, 296 E2E gồm modules-12.spec 23 ca: Overview theo quyền + link nhanh, Products server-side, Settings theme/ngôn ngữ/mật độ, AC-17 menu và Forbidden; 3 trang × 3 kích thước × 2 theme axe 0 serious/critical, console 0 lỗi, không tràn ngang) | `pnpm preview` → / , /products , /settings · admin@eaf-demo.vn / demo | Ảnh ở `docs/evidence/step-12/`. Initial JS 85 KiB gzip (entry). Chưa đối chiếu canvas (chưa có). |
| 2026-12-18 | 13 | `pnpm verify` pass (201 unit, 311 E2E gồm workspace.spec 15 ca: AC-01 (deep link, không tab trùng, thiếu quyền không có tab), AC-26 (filter B thay A, xóa selection, không tab mới), WS-02/03/04/05/06, nhân bản khác tạo mới; thanh tab 3 kích thước × 2 theme axe 0 serious/critical, console 0 lỗi, không tràn ngang) | `pnpm preview` → /users rồi mở thêm chi tiết/sửa · admin@eaf-demo.vn / demo | Ảnh ở `docs/evidence/step-13/`. Initial JS 86.6 KiB gzip. Dirty guard, giữ tab qua refresh ở Bước 14. |
| 2026-12-18 | 14 | `pnpm verify` pass (205 unit, 324 E2E); dirty-guard.spec 13 ca: AC-10 (giữ draft khi chuyển tab, đóng tab/Back bị guard, Lưu và đóng chỉ đóng khi đã lưu, lưu lỗi thì ở lại), WS-09 pending không đóng được, WS-10 tab dirty không unmount, AC-11 khôi phục tab có quyền không khôi phục draft, UX-01/02 drawer + Escape/click ngoài qua guard + focus trả về; axe 0 serious/critical | `pnpm preview` → /users, nút mắt cạnh tên; /users/u3/edit rồi gõ dở và đóng tab · admin@eaf-demo.vn / demo | Ảnh ở `docs/evidence/step-14/`. Lượt sau: xem `docs/next-prompt.md`. |
| 2026-12-19 | 15 | `pnpm typecheck/lint/check:boundaries` 0 lỗi; 208 unit (thêm PC-12, PC-07, WS-15); 329 E2E pass (session-sync.spec 5 ca: AC-25 logout ≤2s + axe, AC-28 thu hồi quyền theo chu kỳ 15 phút + window B đồng bộ + ghi trực tiếp bị 403, AC-12/FM-20 reauth tại chỗ giữ draft và không rời trang, hết phiên đồng bộ hai window, logout từ hộp thoại purge draft) | `pnpm preview` · admin@eaf-demo.vn / demo | Ảnh ở `docs/evidence/step-15/`. AC-28 chỉ trên mock; server push (PC-12d) chưa có; chưa có E2E riêng cho việc bỏ tab mất quyền (chỉ có logic WS-13 trong useWorkspace). Sửa WS-04 hỏng từ trước, xem decisions. Đã đo console/network/hiệu năng bằng Chrome DevTools MCP: chưa (không có MCP trong phiên này) |
| 2026-12-19 | 16 | `pnpm verify` pass (210 unit, 332 E2E gồm resilience.spec 3 ca: AC-13 widget ném lỗi → tile còn lại/menu dùng được, mã tham chiếu trùng log, axe 0 serious/critical; AC-04 response chậm không ghi đè tìm kiếm mới; AC-18 50 chu kỳ: node/listener phẳng, heap +4–8% sau 30 chu kỳ làm nóng) | `pnpm preview` · admin@eaf-demo.vn / demo | Số đo ở `docs/evidence/step-16/heap-50-cycles.json`. AC-18 theo chữ §8.4: khoảng +60–70% so với trước chu kỳ đầu (warm-up, bão hòa) nên CHƯA đạt theo định nghĩa baseline nghiêm ngặt, xem decisions. Chưa đo bằng Chrome DevTools MCP (không có trong phiên) |
| 2026-12-19 | 17 | `pnpm verify` pass (213 unit gồm hotkeys, 357 E2E; a11y-keyboard.spec 25 ca: AC-33 (`/`, Ctrl+S/Ctrl+Enter, IME composition qua CDP không kích hoạt lưu), AC-15 (search grid và form: input giữ nguyên, không gửi request trước compositionend), AC-16 (modal giữ focus, trả focus đúng, Tab đi hết form), AC-30 (focus ring solid 2px offset 2px ở light/dark trên primary, danger, input, checkbox), axe 0 serious/critical trên 9 màn × light/dark) | `pnpm preview` · admin@eaf-demo.vn / demo | Sửa lỗi trả focus của Dialog/AlertDialog. Chưa chạy screen reader thật, chưa thử IME thật/Firefox/Safari. Ctrl+K, `?` là P1 |
| 2026-12-19 | 18 | `pnpm verify` pass (213 unit, 521 E2E trên Chromium + WebKit, 3 skip vì chỉ Chromium có CDP; responsive.spec: luồng mobile đăng nhập → menu → danh sách → chi tiết light/dark, không tràn ngang ở 1440/1024/390 trên 6 màn; AC-29 từ B05 vẫn pass trên cả hai engine) | `pnpm preview` · viewer@eaf-demo.vn / demo | Ảnh ở `docs/evidence/step-18/`. Firefox và Edge BLOCKED (xem decisions): máy không chạy được/không có. Sửa lỗi trả focus trên Safari |
| 2026-12-19 | 19 | `pnpm verify` pass (213 unit, 525 E2E Chromium + WebKit; loading-timing.spec AC-31: 200ms không skeleton, 800ms skeleton ≥500ms một lần). Baseline lab `pnpm perf` 100 lần/kịch bản: LCP median/p95 120/128ms (CPU 4×: 348/352), CLS 0, không long task, initial JS 252 KiB gzip (≤300), grid 100 dòng p95 35ms (4×: 126ms), tương tác cục bộ p95 18ms | `pnpm preview` · admin@eaf-demo.vn / demo | `docs/evidence/step-19/` (perf-report.md, perf-baseline.json, redundancy-review.md). **Gõ vào form p95 4× = 50,6ms, vượt 50ms 0,6ms (số đo thiên cao, chưa kết luận).** Chỉ là lab, không đo mạng/backend, chưa phải thiết bị D-05, chưa đo scroll FPS, chưa có Chrome DevTools MCP/Lighthouse. AC-31 PASS; AC-27/AC-34 **chưa đạt trọn vẹn**: 2 mục R-01 có chủ đích chờ quyết định thiết kế (theme/ngôn ngữ lặp ở Settings, drawer xem nhanh lặp hàng grid), chưa đối chiếu canvas (chưa có) |
| 2026-12-19 | 20 | `pnpm verify` exit 0 ở revision `f14fc7a` (213 unit, 525 E2E Chromium + WebKit, 3 skip chỉ-Chromium). Bảng chức năng P0 ↔ màn hình ↔ luồng ↔ AC, bảng AC-01…35 PASS/FAIL/BLOCKED/N/A, README, danh sách D-xx còn mở: `docs/handover-mvp.md`. P0 áp dụng được trên mock: PASS phần lớn; **FAIL: AC-18 (chữ §8.4), AC-34; BLOCKED: AC-27**; PASS một phần: AC-14, AC-32 | `pnpm build && pnpm preview` → http://localhost:4173 · admin@eaf-demo.vn / demo | Chưa push. Chưa có Chrome DevTools MCP, canvas tham chiếu, Firefox/Edge, screen reader, IME thật |
| 2026-12-19 | 21 (làm lại UI) | Nhận diện "sổ sách" V-01…V-07 (spec §3.0). tokens:contrast 48 cặp 0 lỗi; typecheck/lint/prettier/depcruise sạch; 213 unit pass (sửa setup jest-dom); build OK, entry ≈78 KiB gzip; E2E 521 pass + 3 skip trên Chromium + WebKit (axe nằm trong bộ này); 200 snapshot Storybook chụp lại có chủ đích, chỉ Chromium | `pnpm preview` · admin@eaf-demo.vn / demo | Chưa đo bằng Chrome DevTools MCP; chưa commit; ảnh mới ở `docs/evidence/step-21/`; ảnh step-09/11/12 đã được E2E chụp lại theo giao diện mới. Phân trang grid đã căn thẳng hàng. |
| 2026-12-19 | 22 (chi tiết Users + Products) | Khung chi tiết chung (RecordDetail), trang `/products/:id` mới, chi tiết Users thiết kế lại. typecheck/lint/prettier/depcruise sạch; 213 unit; E2E 545 pass + 3 skip (thêm `detail-pages.spec` 24 ca: link từ danh sách, dải số liệu, tồn kho null, 404, Viewer không thấy nút ghi, axe 0 serious/critical, console 0 lỗi, không tràn ngang ở desktop/mobile × light/dark) | `pnpm preview` → /users/u5 , /products/p1 · admin@eaf-demo.vn / demo | Ảnh `docs/evidence/step-21/detail-*.png`. Trường mới của Product là giả định mock. Chưa đo bằng Chrome DevTools MCP. AC-18 có 1 lần lỗi khi chạy đầy đủ (xem decisions). |
| 2026-12-19 | 23 (trang còn thiếu) | Tạo/sửa Sản phẩm, Hồ sơ của tôi, Vai trò và quyền, Nhật ký hoạt động (3 module mới `account`, `roles`, `audit`). typecheck/lint/prettier/depcruise sạch; 213 unit; E2E 603 pass + 3 skip (thêm `admin-pages.spec` 58 ca: luồng tạo→xem→sửa sản phẩm với SKU số 0 đầu và SKU trùng, ma trận quyền, lọc nhật ký, Manager/Operator/Viewer không thấy và bị chặn ở /roles /audit, axe 0 serious/critical, console 0 lỗi, không tràn ngang desktop/mobile × light/dark); entry JS 80 KiB gzip | `pnpm preview` → /account , /roles , /audit , /products/new · admin@eaf-demo.vn / demo | Ảnh `docs/evidence/step-21/page-*.png`. Dữ liệu và quyền mới là giả định mock (xem decisions). Chưa đo Chrome DevTools MCP. |
| 2026-12-19 | 24 (hoàn thiện) | Nhãn tab theo tên bản ghi, Khóa/Mở khóa ở chi tiết Users, nhật ký ghi thao tác thật trên mock, Tổng quan có "Hoạt động gần đây". typecheck/lint/prettier/depcruise sạch; 213 unit; E2E 619 pass + 3 skip (thêm 16 ca trong `admin-pages.spec`; `workspace`, `dirty-guard`, `resilience` đổi cách xác định tab sang URL vì nhãn tab giờ là tên); entry JS 81 KiB gzip | `pnpm preview` · admin@eaf-demo.vn / demo | Mock mất dữ liệu khi tải lại trang. Chưa đo Chrome DevTools MCP. |
| 2026-12-19 | 25 | Xóa sản phẩm ở chi tiết (`products.delete`, xác nhận bằng SKU). typecheck/lint/prettier/depcruise sạch; 213 unit; E2E 621 pass + 3 skip; entry JS 81 KiB gzip | `pnpm preview` · admin@eaf-demo.vn / demo | Chưa đo Chrome DevTools MCP. |
| 2026-12-19 | 26 | Rà R-01…R-10 lần 2 (AC-34 đạt theo checklist, AC-27 vẫn BLOCKED), Ctrl/Cmd+Enter trong AlertDialog. typecheck/lint sạch; 214 unit; E2E 621 pass + 3 skip | `pnpm preview` · admin@eaf-demo.vn / demo | `docs/evidence/step-24/`. Còn BLOCKED: canvas tham chiếu, Firefox/Edge, DevTools MCP, người bản ngữ duyệt JA, định nghĩa baseline heap (AC-18). |
| 2026-12-19 | 27 | Đọc lại bằng ảnh 404, hộp thoại xóa, guard, thanh tab; sửa guard hiện mã thay vì tên tab. 214 unit; E2E 621 pass + 3 skip | `pnpm preview` · admin@eaf-demo.vn / demo | `docs/evidence/step-24/`. Reauth đã đọc lại bằng ảnh. |
| 2026-12-19 | 28 (P1: bảng lệnh) | Ctrl/Cmd+K đi tới trang trong menu đã lọc quyền, `?` mở bảng phím tắt (§2.2.4). typecheck/lint/depcruise sạch; unit pass (thêm 2 ca CommandPalette); E2E 625 pass + 3 skip (thêm `command-palette.spec` 4 ca, axe 0 serious/critical trên Chromium + WebKit); entry JS 81 KiB gzip | `pnpm preview` · viewer@eaf-demo.vn / demo | Chỉ điều hướng trang; chưa có lệnh hành động/tìm bản ghi. Chưa đo Chrome DevTools MCP. |
| 2026-12-19 | 29 (P1: xuất CSV) | Nút "Xuất CSV (trang này)" ở grid Người dùng: UTF-8 BOM, CRLF, chống formula injection, dòng watermark `[MOCK] MOCK DATA` (DG-17, AC-32). typecheck/lint/depcruise sạch; 218 unit (thêm csv.test); E2E 628 pass + 1 fail (AC-18 chạy cả bộ, chạy riêng và trên bản trước thay đổi đều pass: flaky đã ghi từ Bước 22) + 3 skip; entry JS 81 KiB gzip | `pnpm preview` → /users · admin@eaf-demo.vn / demo (viewer không thấy nút) | Chỉ xuất trang hiện tại, chưa xuất toàn bộ kết quả khớp (cần backend job, DG-17). Quyền `users.export` là giả định mock (Administrator, Manager). Chưa bật cho Products/Audit. |
| 2026-12-19 | 30 (P1: chế độ xem đã lưu) | Menu "Chế độ xem" ở grid Người dùng: lưu/áp/xóa cấu hình (cột ẩn, filter, sort), tối đa 10, giữ qua tải lại; bỏ ID cột/filter/sort không còn tồn tại (DG-08, AC-22). typecheck/lint/depcruise sạch; 221 unit (thêm views.test); E2E 633 pass + 3 skip (thêm `saved-views.spec` 4 ca; axe trên /users vẫn 0 serious/critical); entry JS 81 KiB gzip | `pnpm preview` → /users · admin@eaf-demo.vn / demo | Lưu ở localStorage theo trình duyệt, chưa đồng bộ giữa thiết bị/người dùng (cần backend). Không lưu từ khóa tìm kiếm. Bật qua prop `savedViews`, mới dùng ở Users. Chưa có canvas thiết kế cho menu này. |
| 2026-12-19 | 31 (P1: trình soạn vai trò RBAC) | Tạo/xem/sửa/xóa vai trò tự tạo (`/roles/new`, `/roles/:id`), bộ chọn quyền theo đối tượng, gán vai trò cho người dùng (form, bộ lọc, chi tiết), vai trò hệ thống chỉ xem, ghi nhật ký tạo/sửa/xóa vai trò. typecheck/lint/depcruise sạch; 224 unit (thêm PermissionPicker); E2E 8 ca mới `roles-editor.spec` pass 3 lần liên tiếp trên Chromium + WebKit (axe 0 serious/critical trên chi tiết vai trò); entry JS 86 KiB gzip | `pnpm preview` → /roles · admin@eaf-demo.vn / demo | Quy tắc là giả định mock (xem decisions). Vai trò tự tạo chưa ảnh hưởng quyền đăng nhập của 4 tài khoản thử; PC-12 (đồng bộ khi quyền đổi) chưa áp cho vai trò tự tạo. Chưa có canvas thiết kế, chưa chụp ảnh đối chiếu, chưa đo DevTools MCP. Chưa chạy lại toàn bộ E2E sau lần sửa cuối của test. |
| 2026-12-20 | 32–34 (EAF v2, nhánh `eaf-v2`) | Spec v1.4 (V2-01…07); token V2 (63 token, contrast 70 cặp 0 lỗi); Card/Avatar/StatBox/Timeline/DropdownMenu/Chart; sidebar tối + lọc menu + flyout; header tìm kiếm/toàn màn hình/menu người dùng; breadcrumb trong nội dung, footer; Tổng quan 4 ô số + 2 biểu đồ + timeline + người dùng mới. Đã chạy trong lúc làm (commit 094ed16): typecheck/lint/depcruise sạch; unit 246+ pass; E2E 661 pass + 3 skip Chromium + WebKit; initial JS 226,3 KiB gzip (script + modulepreload), Recharts chunk riêng. **Chưa chạy** `pnpm verify` trọn gói, chưa chụp ảnh `docs/evidence/step-34/`, chưa đo Chrome DevTools (người dùng yêu cầu dừng chạy test nặng) | `pnpm preview` · admin@eaf-demo.vn / demo | Breadcrumb căn trái, trùng tiêu đề trang: gộp vào PageHeader ở bước 35. Snapshot story win32 của shell lệch. |
| 2026-12-20 | 35 (nhánh `eaf-v2`) | Card cho grid, form, trang chi tiết, Cài đặt, ma trận vai trò; avatar ở danh sách/chi tiết Users và Tài khoản; breadcrumb "Trang chủ / …" (ẩn ở Tổng quan); hộp đăng nhập + Quên mật khẩu (mock, luôn cùng thông báo); trang 500 và bảo trì (503) khi khởi động lỗi. **Chưa chạy** typecheck/lint/unit/E2E/build (theo CLAUDE.md §6). Test mới: `App.test.tsx` (3 ca), `RecordDetail.test.tsx`, `Breadcrumb.test.tsx`, `mocks.test.ts`, `tests/e2e/auth-pages.spec.ts`, 1 ca ở `users-list.spec.ts` | `pnpm preview` · admin@eaf-demo.vn / demo | Tabs Thông tin/Hoạt động/Quyền chuyển sang Bước 37 (cần dữ liệu mới). Snapshot story breadcrumb đã xóa, cần `pnpm e2e tests/e2e/stories.spec.ts --update-snapshots` khi chạy. |
| 2026-12-20 | 36 (nhánh `eaf-v2`) | Chuông thông báo (10 mới nhất, polling 30s, đánh dấu đã đọc, đồng bộ cửa sổ) + `/notifications`; ô tìm kiếm header → `/search?q=` nhóm Người dùng/Sản phẩm/Vai trò theo quyền; Yêu thích (nút sao ở chi tiết) và Gần đây trong sidebar + bảng lệnh, chỉ lưu loại + ID. **Chưa chạy** typecheck/lint/unit/E2E/build. | `pnpm preview` · admin@eaf-demo.vn / demo | Header mobile thêm chuông: chưa đo tràn ngang ở 390px (có ca E2E). Kế hoạch: `docs/superpowers/plans/2026-12-20-eaf-v2-step-36.md` |
| 2026-12-20 | 37 (nhánh `eaf-v2`) | `/reports` (kỳ tháng/quý/năm, 3 biểu đồ, bảng số liệu, CSV; quyền `reports.read`); Hồ sơ v2 (ảnh đại diện PNG/JPEG ≤ 1 MB, tab Hoạt động của tôi, tab Quyền); chi tiết Người dùng có tab Thông tin/Hoạt động/Quyền; component Tabs. **Chưa chạy** typecheck/lint/unit/E2E/build. | `pnpm preview` · admin@eaf-demo.vn / demo (manager@eaf-demo.vn cũng xem được Báo cáo) | Ảnh đại diện mất khi tải lại trang (chỉ trong bộ nhớ mock). Kế hoạch: `docs/superpowers/plans/2026-12-20-eaf-v2-step-37.md` |
| 2026-12-20 | 38 phần Nháp (nhánh `eaf-v2`) | `/purchase-orders` danh sách, chi tiết, tạo/sửa master-detail (dòng SKU + số lượng), chỉ trạng thái Nháp, không thành tiền; tìm kiếm toàn cục có Đơn mua hàng. **Chưa chạy** test. | `pnpm preview` · admin@eaf-demo.vn / demo | Bị chặn: trạng thái, người duyệt, hạn mức, thuế/làm tròn (D-09), xóa đơn. Kế hoạch: `docs/superpowers/plans/2026-12-20-eaf-v2-step-38-draft.md` |
| 2026-12-20 | 38 (nhánh `eaf-v2`) | Người dùng ủy quyền chốt quy tắc. Đơn mua hàng đủ vòng đời: Nháp → Chờ duyệt → Đã duyệt/Bị từ chối, Hủy; tách nhiệm vụ (không tự duyệt); hạn mức Manager 10.000 USD; đơn giá + thuế 0/5/8/10% theo dòng, làm tròn half-up từng dòng bằng BigInt; 409 khi trạng thái lệch; nhật ký submit/approve/reject/cancel. Quyền đổi tên theo spec PC-09: `purchase-orders.*`. **Chưa chạy** test. | `pnpm preview` · admin@eaf-demo.vn / demo; manager@eaf-demo.vn / demo để thử hạn mức (PO-000003) | Quy tắc là giả định, chờ Product Owner xác nhận (D-09). Kế hoạch: `docs/superpowers/plans/2026-12-20-eaf-v2-step-38.md` |
| 2026-12-20 | Sửa rà soát, Đợt 1 (nhánh `eaf-v2`) | Bảo mật và thành công giả: P0-1 (quyền `users.assign-role`, chỉ gán vai trò ⊆ quyền người gán), P0-2 (khóa/mở khóa cần `users.lock`), P0-8 (allowlist/enum ở mock Users + Products), R1 (không cấp quyền mình không có, nhật ký +/-), R2 (LAST_ADMIN/SELF_PROTECT), P0-3, U5 ("Kiểm tra lại" so field đã gửi), U4 (báo kết quả kiểm tra). **Chưa chạy** typecheck/lint/test/E2E. | — | Quyết định cần chủ sản phẩm xác nhận ghi trong `docs/decisions.md`; trạng thái từng mục ở `docs/reviews/2026-12-20-ui-ux-rbac-audit.md`. |
| 2026-12-20 | Sửa rà soát, Đợt 2 (nhánh `eaf-v2`) | Chống gửi trùng và mất dữ liệu: P0-4, P0-7, P0-6, P0-5 (router cố định + guard), U1 (version/If-Match/412 cho Products, Roles, PO), U6, S1, S4. **Chưa chạy** test. | - | Cần xác nhận: S4, U1 |
| 2026-12-20 | Sửa rà soát, Đợt 3 (nhánh `eaf-v2`) | Trợ năng: A1 (focus sau khi gỡ phần tử), A2 (trả focus overlay), A3 (Select/PermissionPicker nhận ref + lỗi), A4 (focus ring ô lọc menu) và P2 a11y: focus khi đổi route, aria-rowcount/rowindex, aria-controls Tabs, chuông thông báo, Toast viewport, StatBox token, tổng PO debounce, lỗi lý do focus, tên grid, skeleton có chữ. **Chưa chạy** test. | - | Cần xác nhận: phím tắt 2.1.4 |
| 2026-12-20 | Sửa rà soát, Đợt 4 (nhánh `eaf-v2`) | Phần còn lại: R3 (ghi giả định export), R4 (ẩn Cài đặt), R5 (`overview.read` cho route/menu), U2 (grid lỗi không giữ dòng cũ), U3 (khóa ô khi chưa rõ; PO tạo có Idempotency-Key + Kiểm tra lại), U7 (CSV), U8, U9 (chỗ chèn CSRF), U10, S2, S3, S5, S6 và P2 (Báo cáo, guard trước body, người gửi duyệt, scope lưu trữ grid, hotkey, thông báo một lần, xác nhận xóa/ghi đè view, sort đúng kiểu, ngày thật, múi giờ, avatar unknown, GET timeout, đồng bộ theme/ngôn ngữ). **Chưa chạy** test. | - | Cần xác nhận: Báo cáo/audit.read, người gửi duyệt PO, decimal CSV, CSRF D-02, export server |
| 2026-12-21 | 39 (nhánh `mvp-polish`) | Spec v1.5 (Phụ lục F: §3.1 theo `tokens.json`, checklist §2.2.5, §1.3.1, RA-01…08, AC-36…40, baseline heap AC-18, PC-31). Foundation 16 mục (menu grid ở 390px, nút overlay thống nhất, focus trên sidebar, header 320px, heading cho 404/403). Module CRUD 12 mục (nhân bản sản phẩm, export + saved views cho Products/PO, yêu thích PO, empty state có nút tạo, menu "Thao tác khác" ở chi tiết Users, lưới dòng PO). Module phụ trợ 13 mục (nhật ký lọc loại đối tượng + xuất + link bản ghi, key i18n thiếu ở Tổng quan/Hồ sơ/Thông báo, donut gộp "Khác", highlight tìm kiếm, bỏ lặp ở Hồ sơ). **Chưa chạy** typecheck/lint/unit/E2E/build; chưa chụp ảnh đối chiếu | `pnpm preview` · admin@eaf-demo.vn / demo | Chưa làm: lọc nhật ký theo khoảng thời gian (cần filter ngày ở DataGrid), bulk cho Products/PO, `formatCurrency` giữ số lẻ, mount Toast. Cần nhìn lại bằng ảnh: header ở 320/360px, lưới dòng PO ở 1024px. Nhiều E2E đổi vì Nhân bản/Xóa của Users vào menu. |
| 2026-12-21 | 39, cổng tĩnh (nhánh `mvp-polish`) | `pnpm typecheck` exit 0, `pnpm lint` exit 0 (ESLint + Prettier), `pnpm check:boundaries` exit 0 (420 module, 1.628 phụ thuộc, 0 vi phạm). Đã sửa 9 lỗi kiểu và 7 lỗi lint có từ Bước 34–38; thêm `.gitattributes` ép LF. **Chưa chạy** unit, build, E2E | - | `pnpm install` còn báo `ERR_PNPM_IGNORED_BUILDS` (esbuild) chờ người dùng duyệt trong `pnpm-workspace.yaml` |
| 2026-12-21 | 39, unit (nhánh `mvp-polish`) | `pnpm test`: 83 file, 381 ca pass. Sửa lỗi thật P0-6: route `lazy` tải hỏng để trắng vùng nội dung (test `RouteError.test.tsx` đỏ từ Đợt 2, chưa từng chạy); giờ route bọc bắt lỗi. typecheck, lint, check:boundaries chạy lại exit 0. **Chưa chạy** build, E2E | - | `OverviewPage.test.tsx` đỏ 1 lần khi chạy cả bộ, chạy riêng và chạy lại đều xanh: nghi do biểu đồ lazy chậm khi máy tải nặng, chưa xác định nguyên nhân |
| 2026-12-21 | 39, build (nhánh `mvp-polish`) | `pnpm build` exit 0 (tokens:build, `tsc -b`, `vite build`), không cảnh báo. Initial JS (script + modulepreload trong `dist/index.html`) 256,6 KiB gzip, trong ngân sách 300 KiB (§8.4); Recharts (125,5 KiB) và MSW (171,1 KiB) ở chunk riêng, không nằm trong initial. **Chưa chạy** E2E, Console, Network, Accessibility, Hiệu năng | `pnpm preview` → http://localhost:4173 · admin@eaf-demo.vn / demo | esbuild chưa được duyệt trong `pnpm-workspace.yaml` nhưng build vẫn chạy |
| 2026-12-21 | 39, E2E (nhánh `mvp-polish`) | Chromium: 257/257 pass (lần đầu 142 pass, 123 đỏ). Sửa lỗi thật: chuông thông báo vi phạm axe trên mọi màn (~110 ca); tiêu đề chi tiết người dùng rộng 0 ở mobile; trang kẹt chuột sau khi hủy hộp thoại đăng xuất; hộp thoại "Chưa thể đóng" thừa sau Back → "Lưu và đóng"; menu Chế độ xem tự đóng sau khi lưu; link trong dòng hoạt động chỉ khác màu; `q` bị lưu vào sessionStorage. Sửa test cũ: 3 locator/câu chữ, nới thời gian chờ biểu đồ lazy ở unit Tổng quan. Unit 381/381, typecheck, lint, check:boundaries, build chạy lại exit 0 | `docs/evidence/step-*` (ảnh chụp lại) | **Chưa chạy**: `grid.spec.ts` (6 ca) và `stories.spec.ts` vì cần build Storybook; WebKit, Firefox, Edge; đo hiệu năng. Bỏ `q` khỏi workspace storage: người dùng đã xác nhận |
| 2026-12-21 | 39, Storybook (nhánh `mvp-polish`) | `pnpm build-storybook` exit 0. `grid.spec.ts` + `stories.spec.ts` trên Chromium: 226/226 pass (gồm axe từng story). Lần đầu 53 ca đỏ, đều là so ảnh: 24 story mới chưa có ảnh gốc (đã ghi), 29 ảnh gốc còn là giao diện trước V2 hoặc trước Bước 36–39 (đã cập nhật sau khi xem bằng mắt 6 ảnh đại diện: sidebar, appshell, datagrid, alertdialog, outcomebanner, statusbadge). Không có ca đỏ về chức năng hay a11y | `tests/e2e/stories.spec.ts-snapshots/` | **Chưa chạy**: WebKit, Firefox, Edge; đo hiệu năng. Story OutcomeBanner dùng nút cỡ md cạnh nút "Sao chép mã" cỡ sm nên lệch hàng (chỉ ở story, màn thật dùng sm) |
| 2026-12-21 | 40, giao diện mềm hơn (nhánh `mvp-polish`, spec v1.6) | Bo góc 6/10/14, bóng tỏa nhạt, chuyển trạng thái 150ms (V2-08), ô số Tổng quan thành Card với ô icon màu. Đã xem bằng mắt Tổng quan (sáng, tối), danh sách và chi tiết người dùng, hộp thoại khóa, form thêm mới. typecheck, lint, check:boundaries exit 0; unit 381/381; build và build-storybook exit 0; Playwright Chromium 485/485 (app + grid + story), ảnh gốc story cập nhật theo token mới trong cùng lần chạy | `tests/e2e/stories.spec.ts-snapshots/`, `docs/evidence/` | **Chưa chạy**: WebKit/Firefox, đo hiệu năng; chưa xem mobile/tablet bằng mắt; ảnh gốc story không được chạy lại lần hai để xác nhận ổn định |
| 2026-12-21 | 41, thao tác hàng loạt cho Sản phẩm và Đơn mua hàng (DG-14, nhánh `mvp-polish`) | Sản phẩm: Ngừng bán, Xóa (gõ XÓA). Đơn mua hàng: Duyệt, Hủy đơn; đơn tự lập, vượt hạn mức hay sai trạng thái báo theo từng đơn. Mock `/products/bulk`, `/purchase-orders/bulk`; i18n vi/ja/en. typecheck, lint, check:boundaries exit 0; unit 381/381; build exit 0; Playwright Chromium: lần chạy đủ 487/488, ca đỏ là locator cũ ở `modules-12.spec.ts` (đã sửa), chạy lại 5 spec liên quan 83/83; `bulk.spec.ts` mới 3/3 gồm axe trên hộp thoại. Đã xem thanh hàng loạt bằng mắt ở Đơn mua hàng | `tests/e2e/bulk.spec.ts` | **Chưa chạy** lại toàn bộ Playwright sau khi sửa locator; chưa có unit test riêng cho `useBulk` và hai handler (chỉ có E2E); chưa test ca mất kết quả (unknown) và ca vượt hạn mức; JA chưa có người bản ngữ duyệt (D-07) |
| 2026-12-21 | 41b, "Gửi duyệt" hàng loạt cho Đơn mua hàng (PO-R03, DG-14) | Thêm thao tác thứ ba trên thanh hàng loạt; quy tắc gửi duyệt tách thành `submitProblem()` dùng chung cho đơn lẻ và hàng loạt. Sửa lỗi dữ liệu mock có từ Bước 38: 20/24 đơn không có trạng thái. typecheck, lint, check:boundaries exit 0; unit 381/381; build exit 0; Playwright Chromium 489/489 (chạy đủ sau mọi thay đổi) | `tests/e2e/bulk.spec.ts` (4 ca) | E2E mới chỉ phủ ca gửi duyệt bị chặn (4 đơn nháp trong fixture đều thiếu ngày giao), chưa có ca gửi duyệt thành công hàng loạt; số liệu Tổng quan/Báo cáo liên quan tới đơn mua hàng đổi theo fixture đã sửa, chưa xem lại bằng mắt |
| 2026-12-21 | 42, lọc khoảng ngày ở Nhật ký hoạt động (PC-31, spec v1.6 mục 4) | Hai ô "Từ ngày", "Đến ngày" trên thanh lọc; giữ trên URL và qua tải lại; mock lọc theo ngày ở múi giờ nghiệp vụ; i18n vi/ja/en. typecheck, lint, check:boundaries exit 0; unit 381/381; build exit 0; Playwright Chromium 490/490 (chạy đủ). Đã xem bằng mắt ở desktop và mobile 375 | `tests/e2e/admin-pages.spec.ts` (ca "lọc theo khoảng ngày") | Ô ngày là control gốc của trình duyệt nên định dạng hiển thị theo ngôn ngữ trình duyệt, không theo ngôn ngữ app; không chặn "từ" lớn hơn "đến"; chưa có unit test riêng cho nhánh lọc ngày của handler (chỉ E2E); chưa chạy WebKit/Firefox |
| 2026-12-21 | 43, gắn toast cho xác nhận ngắn (UX-06, UX-09, R-05) | `ToastProvider` gắn ở `App.tsx`; 7 trang (Người dùng, Sản phẩm, Vai trò, Đơn mua hàng: chi tiết và danh sách) báo "đã tạo/lưu/xóa", chuyển trạng thái đơn, khóa/mở khóa bằng toast thay cho Alert xanh. Nhãn đọc của toast theo ngôn ngữ app (trước là "Notification" mặc định của Radix). typecheck, lint, check:boundaries exit 0; unit 381/381; build exit 0, initial JS 90,15 KiB gzip; Playwright Chromium 490/490 (chạy đủ sau lần sửa cuối). Đã xem toast bằng mắt ở chi tiết người dùng | 18 khẳng định E2E đổi sang khớp nguyên văn (`exact: true`) vì toast có thêm bản đọc cho trình đọc màn hình | Storybook chưa build lại (story Toast không đổi hình); chưa kiểm bằng trình đọc màn hình thật; chưa xem toast ở mobile và dark; toast nằm đè lên góc phải footer khi hiện |
