# Bàn giao MVP trên mock (Bước 20)

- **Phạm vi:** giao diện và luồng cho chức năng P0 (spec §1.3) trên dữ liệu mock. Không backend, không API thật.
- **Kết quả mock chỉ chứng minh frontend contract**, không chứng minh bảo mật hay atomicity ở production (spec §9.1).
- **Revision đã kiểm:** `f14fc7a` (nhánh `main`). Các commit sau chỉ thêm tài liệu (README, file này). Commit chưa push lên remote.
- **Môi trường kiểm:** macOS arm64 (Darwin), Node v24.21, pnpm 12, Chromium và WebKit của Playwright, fixture trong `src/mocks/fixtures/`.
- **Lệnh:** `pnpm verify` = exit 0: 213 unit, 525 E2E pass (Chromium + WebKit), 3 skip (chỉ Chromium có CDP: heap và IME giả lập), build, Storybook, token/contrast.
- **Chạy thử:** `pnpm build && pnpm preview` → http://localhost:4173 · tài khoản `admin@eaf-demo.vn` / `demo` (ba vai trò khác ở `README.md`). Chạy cục bộ, không mở công khai.

## 1. Chức năng P0 ↔ màn hình ↔ luồng ↔ AC

| Capability P0 (§1.3) | Màn hình / thành phần | Luồng chạy được đầu-cuối | AC liên quan | Trạng thái |
|---|---|---|---|---|
| Shell: sidebar, header, route, breadcrumb | `AppShell`, 3 breakpoint | Điều hướng theo quyền, thu gọn sidebar, menu mobile | AC-17, AC-29, AC-35 | PASS |
| Shell: workspace tabs | Thanh tab, deep link, khôi phục sau refresh | Mở/đóng tab, không tab trùng, đủ 12 tab thì hỏi đóng, refresh khôi phục tab có quyền | AC-01, AC-11, AC-26 | PASS |
| Shell: drawer | Drawer xem nhanh / sửa nhanh (Users) | Mở từ danh sách, Escape và click ngoài qua guard, trả focus | AC-10, AC-16 | PASS |
| UI: token, light/dark/system, VI/JA/EN, control tự quản | Design system, Storybook (21 component, 82 story) | Đổi theme/ngôn ngữ không reload, giữ state | AC-14, AC-30 | PASS một phần: JA chưa được người bản ngữ duyệt (D-07) |
| Grid Standard | Users list, Products list | Tìm, lọc, sắp xếp, phân trang server, chọn xuyên trang, bulk, ẩn cột, density | AC-03, AC-04, AC-05, AC-06, AC-15, AC-35 | PASS |
| Form: CRUD, validation, draft in-memory | Users tạo / xem / sửa / nhân bản / xóa | Lỗi theo field, double submit, unknown outcome, conflict, dirty guard | AC-06 … AC-10, AC-12 | PASS |
| Core: auth, session, permission | Đăng nhập, đăng xuất, Forbidden, 404 | 4 vai trò; thiếu quyền → Forbidden; API protected không gọi trước session | AC-02, AC-12, AC-28 | PASS trên mock; production BLOCKED (D-02, D-03) |
| Core: đồng bộ đa cửa sổ | Hai window cùng session | Logout/hết phiên/đổi quyền ở A → B khóa hoặc cập nhật ≤2s | AC-25, AC-28 | PASS trên mock |
| Core: registry, API client, preferences | Manifest module, Settings | Thêm module chỉ bằng manifest; preferences lưu an toàn | AC-17 | PASS |
| Core: error diagnostics | Error boundary, ErrorState có mã tham chiếu | Một khối lỗi không kéo sập khối khác; mã trùng log | AC-13 | PASS |
| Reference app | Overview, Users CRUD, Products list, Settings, Storybook | Như trên | AC-27, AC-34 | **Chưa đạt**, xem §2 |

## 2. Acceptance criteria (AC-01 … AC-35)

PASS = có test tự động chạy được và đã chạy ở revision trên. "Mock" = chỉ chứng minh frontend contract.

| AC | Kết quả | Evidence và ghi chú |
|---|---|---|
| AC-01 | PASS | `workspace.spec` |
| AC-02 | PASS (mock) | `users-crud.spec` (Viewer/Operator/Manager, Forbidden trên URL), `mock.spec` (backend 403), `session-sync.spec`. Phần "backend thật" BLOCKED |
| AC-03 | PASS | `grid.spec` (story 1.204 bản ghi), `users-list.spec` |
| AC-04 | PASS | Unit `useGridData.test`, E2E `resilience.spec` (response chậm 1,5s không ghi đè) |
| AC-05 | PASS | `grid.spec` |
| AC-06 | PASS | `users-list.spec`, `users-crud.spec` (mã `0000021813`, decimal `128.450`) |
| AC-07 | PASS | `users-crud.spec`, test tích hợp B10 |
| AC-08 | PASS | `users-crud.spec` (dblclick) |
| AC-09 | PASS (mock) | `users-crud.spec`, `dirty-guard.spec` WS-09; không có nút gửi lại, "Kiểm tra lại" xác định kết quả |
| AC-10 | PASS | `dirty-guard.spec` |
| AC-11 | PASS | `dirty-guard.spec` |
| AC-12 | PASS (mock) | `session-sync.spec`: reauth bằng hộp thoại tại chỗ, draft và URL giữ nguyên. Phương án PC-05 cuối cùng chờ D-02 |
| AC-13 | PASS | `resilience.spec`, `ErrorBoundary.test` |
| AC-14 | PASS một phần | Giữ state, nhãn, contrast (axe light/dark, 48 cặp token) PASS; bản dịch JA chưa được duyệt (D-07) |
| AC-15 | PASS (giả lập) | `a11y-keyboard.spec` dùng IME giả lập qua CDP trên Chromium (form và search grid); chưa thử IME tiếng Nhật thật, chưa thử Safari |
| AC-16 | PASS (tự động) | `a11y-keyboard.spec` (modal giữ và trả focus, Tab đi hết form). Đã sửa lỗi trả focus của Dialog/AlertDialog. Screen reader thật **NOT RUN** |
| AC-17 | PASS | `modules-12.spec` |
| AC-18 | **FAIL theo chữ §8.4** | `docs/evidence/step-16/heap-50-cycles.json`: node DOM và listener phẳng. Heap +60–70% so với baseline trước chu kỳ đầu (nạp chunk lazy, JIT) rồi bão hòa; 50 chu kỳ sau 30 chu kỳ làm nóng chỉ +4–8%. Cần chốt định nghĩa baseline (spec Phụ lục C, mục 15). Đã soạn đề xuất chờ duyệt: `docs/proposals/ac-18-heap-baseline.md` |
| AC-19, AC-20, AC-22, AC-24 | N/A | P1 hoặc conditional |
| AC-21 | N/A (conditional) | Có 2 kịch bản conflict trong `users-crud.spec` nhưng AC này không thuộc P0 |
| AC-23 | N/A | P2 |
| AC-25 | PASS (mock) | `session-sync.spec`: logout ở A → B về đăng nhập ≤2s, axe 0 lỗi |
| AC-26 | PASS | `workspace.spec` |
| AC-27 | **BLOCKED** | Chưa có canvas tham chiếu để đối chiếu nhất quán; xem AC-34 |
| AC-28 | PASS (mock) | `session-sync.spec`: quyền bị thu hồi, chu kỳ 15 phút chặn action và cập nhật B. Phần "backend thật" BLOCKED |
| AC-29 | PASS | `shell.spec` ở 3 kích thước × 2 theme |
| AC-30 | PASS | `a11y-keyboard.spec`: outline solid 2px offset 2px trên primary, danger, input, checkbox, light và dark |
| AC-31 | PASS | `loading-timing.spec`: 200ms không skeleton; 800ms skeleton ≥500ms, một lần |
| AC-32 | PASS một phần | Badge MOCK DATA và tiền tố `[MOCK]` PASS (`mock.spec`); watermark trong file export N/A đến khi có export (P1) |
| AC-33 | PASS | `a11y-keyboard.spec`, `hotkeys.test` |
| AC-34 | **FAIL** | `docs/evidence/step-19/redundancy-review.md`: đã sửa trang chi tiết Users; còn 2 mục R-01 có chủ đích cần quyết định thiết kế và 5 màn/lớp UI chưa đọc lại bằng ảnh |
| AC-35 | PASS | `grid.spec` ở 1280/1920/2560 trên story DataGrid; trang thật dùng cùng component |

## 3. Việc chưa làm được hoặc chưa kiểm

- **Chrome DevTools MCP không có trong các phiên làm việc**: cổng Console/Network/Hiệu năng của CLAUDE.md §6 được thay bằng kiểm Playwright (console 0 lỗi, không request 4xx/5xx ngoài ca mock, axe) và `pnpm perf`. Không có Lighthouse, INP thật hay LCP trên thiết bị tham chiếu.
- **Canvas "EAF Users screens" chưa tồn tại**: không bước nào đối chiếu được với thiết kế (CLAUDE.md §5); mọi màn mới chỉ bám spec và design system.
- **Firefox: BLOCKED** (bản Playwright 1586 không khởi động được trên máy dev, lỗi profile; đã thử cả ngoài sandbox). **Edge: chưa chạy** (máy không có Edge; cùng engine Chromium). Bật bằng `EAF_FIREFOX=1`, `EAF_EDGE=1`.
- **Screen reader (NVDA/VoiceOver)** và **IME tiếng Nhật thật**: chưa thử tay.
- **Hiệu năng** (`docs/evidence/step-19/perf-report.md`): chỉ là lab trên máy dev; gõ vào form p95 ở CPU 4× = 50,6ms, vượt mục tiêu 50ms 0,6ms (số đo thiên cao, chưa kết luận). Chưa đo scroll FPS; chưa có màn 30/100/300 field hay grid 1.000×30.
- **Ctrl+K, `?`, phím chuyển tab** là P1; Ctrl/Cmd+Enter trong hộp thoại không có form (AlertDialog) chưa làm.
- **Test từng flaky khi máy tải nặng** (`session-sync` AC-12, `resilience` AC-18): đã làm chịu được cả hai thứ tự và tăng làm nóng; không tái hiện được để xác nhận nguyên nhân. Theo dõi khi thêm CI.
- Baseline snapshot Storybook: bản `win32` đã commit, bản `darwin` (200 file) sinh tự động trên máy này và **chưa commit**.

## 4. Quyết định mở D-xx trước khi nối API thật

| ID | Trạng thái | Ảnh hưởng tới bản mock này |
|---|---|---|
| D-01 phạm vi MVP, mục hoãn P1/P2 | Mở | Phạm vi lấy theo §1.3; cần Product Owner xác nhận |
| D-02 auth/IdP, session, CSRF, **phương án reauth giữ draft** | Mở | Mock dùng cookie session giả + hộp thoại reauth tại chỗ; production có thể buộc redirect (PC-05 a/b) |
| D-03 hợp đồng backend (DTO, lỗi, idempotency, version, status lookup) | Mở | Không có `openapi.yaml`; type và giả định ghi ở `src/modules/*/api/` và `docs/decisions.md` |
| D-04 phiên bản, license thư viện | Mở | Phiên bản khóa trong lockfile; license chưa duyệt |
| D-05 thiết bị benchmark, ngưỡng freeze, browser matrix | Mở | Số đo hiện chỉ là lab; Firefox/Edge chưa kiểm |
| D-06 spike suspend/restore, IME, virtualization | Không dùng | Chưa bật suspend (spec cấm trước khi kiểm chứng) |
| D-07 palette, branding, bản dịch JA bởi người bản ngữ | Mở | AC-14 chưa đầy đủ |
| D-08 phân loại dữ liệu nhạy cảm, telemetry | Mở | Draft chỉ in-memory; không lưu dữ liệu nhạy cảm vào storage (WS-11, SEC-01) |
| D-09 làm tròn, import, concurrency, transaction | Chưa cần | Chỉ khi thêm module nghiệp vụ |
| D-10 triển khai reference app và nghiệm thu production | Mở | Tách riêng |
| D-11 timezone hiển thị | Mở | Mock dùng một timezone mặc định; xem `docs/decisions.md` |

## 5. Cần quyết định thiết kế

1. **Settings lặp theme/ngôn ngữ với header** (R-01). Nếu header là nơi duy nhất, Settings chỉ còn density mặc định.
2. **Drawer xem nhanh lặp các trường của hàng grid** (R-01). Thêm trường không có trên grid hoặc bỏ drawer xem nhanh.
3. **Định nghĩa baseline cho tiêu chí heap RES-01** (AC-18).
4. **Cung cấp canvas "EAF Users screens"** để đối chiếu thiết kế (AC-27) và hoàn tất rà soát (AC-34).

## 6. Cập nhật sau Bước 20 (Bước 21–24)

Bảng §1 và §2 ở trên đúng tại revision `f14fc7a`. Sau đó giao diện được làm lại và phạm vi mở rộng theo yêu cầu; chi tiết ở `docs/decisions.md` và `Roadmap.md`:

- Nhận diện thị giác mới (spec §3.0) thay Soft Structuralism; drawer xem/sửa nhanh ở Users đã gỡ (đóng mục R-01 số 2 ở §5).
- Thêm: chi tiết Users và Products (khung `RecordDetail`), tạo/sửa Products, Hồ sơ của tôi, Vai trò và quyền (chỉ đọc), Nhật ký hoạt động (chỉ đọc), Khóa/Mở khóa ở chi tiết Users.
- Rà R-01…R-10 lần 2 (`docs/evidence/step-24/redundancy-review.md`): AC-34 đạt theo checklist, Settings là lệch có chủ đích; AC-27 vẫn BLOCKED. Thêm Ctrl/Cmd+Enter xác nhận trong AlertDialog, xóa sản phẩm.
- Kiểm tra gần nhất: 214 unit, 621 E2E pass và 3 skip (Chromium + WebKit). Các AC ở §2 chưa được chạy lại từng cái; bảng đó không còn là bằng chứng đầy đủ cho revision hiện tại.
- Quyền mới và dữ liệu mới (`products.create`, `roles.read`, `audit.read`, trường `unit`/`description`/`updatedAt` của Product) là giả định mock, chưa có openapi (D-03).

## 7. Cập nhật 2026-12-21 (Bước 39, nhánh `mvp-polish`)

- Spec lên v1.5 (Phụ lục F). AC-18 đổi tiêu chí baseline (sau 30 chu kỳ làm nóng); số đo cũ (+4–8%) khớp tiêu chí mới nhưng **chưa chạy lại**, nên chưa đổi thành PASS. AC-34 theo checklist mới, chưa rà lại. AC-36…AC-40 mới, NOT RUN.
- Mọi thay đổi của Bước 34–39 và 4 đợt sửa rà soát **chưa qua** typecheck, lint, unit, E2E, build. Bảng §1 và §2 không phải bằng chứng cho revision hiện tại.
