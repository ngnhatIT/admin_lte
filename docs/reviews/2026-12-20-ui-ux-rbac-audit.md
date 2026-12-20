# Rà soát toàn diện UI/UX, thao tác người dùng và RBAC — EAF v2

- Ngày: 2026-12-20 · Nhánh `eaf-v2` @ `1a5e425` · Worktree `/Users/bi/Documents/eaf-wt-v2`
- Cách làm: 5 reviewer độc lập đọc code song song (RBAC; luồng & trạng thái; trợ năng & bàn phím; khung ứng dụng; toàn vẹn dữ liệu & bảo mật). **Không chạy** test/build/trình duyệt (CLAUDE.md §6). Phát hiện nặng đã được agent chính đọc lại code để xác nhận; mục đánh dấu *(cần E2E)* là suy luận từ hành vi thư viện, cần chạy để chắc.
- Đối chiếu: spec `docs/EAF-Specification-v1.3.md`, design `docs/superpowers/specs/2026-12-20-eaf-v2-adminlte-redesign-design.md`, quy tắc PO `docs/superpowers/plans/2026-12-20-eaf-v2-step-38.md`.
- Ghi chú: mock MSW đóng vai backend, nên lỗ hổng phía mock = hợp đồng backend còn thiếu.

## Tổng quan

| Mức | Số mục | Ý nghĩa |
|---|---|---|
| P0 | 8 | Bảo mật, thành công giả, mất dữ liệu — sửa trước khi demo/nghiệm thu |
| P1 | 22 | Sai luồng hoặc vi phạm requirement Class M, người dùng gặp thường xuyên |
| P2 | 30+ | Chất lượng, nhất quán, a11y mức thấp |

Điểm mạnh nổi bật: form core thống nhất (khóa gửi trùng, phase unknown, map lỗi theo field), API client không retry mutation, Đơn mua hàng có `actions` do server tính + tách nhiệm vụ + hạn mức + 409, tiền BigInt, focus ring toàn cục, đồng bộ phiên nhiều cửa sổ không mang dữ liệu, storage không chứa token/draft.

---

## P0 — Sửa ngay

| # | Vấn đề | Vị trí | Tình huống | Hướng sửa |
|---|---|---|---|---|
| P0-1 | **Leo thang đặc quyền qua gán vai trò.** PATCH/POST Users chỉ kiểm vai trò tồn tại; ô Vai trò liệt kê mọi vai trò | `mocks/handlers/users.ts:52,171,188`; `UserForm.tsx:248-258` | Operator (có `users.update`) sửa chính mình/người khác thành Quản trị viên → server chấp nhận | Quyền riêng cho đổi vai trò (vd `users.assign-role`); chỉ gán vai trò có tập quyền ⊆ quyền người gán; ẩn/khóa ô khi thiếu quyền (PC-10) |
| P0-2 | **Khóa/mở khóa vượt `users.lock`** qua ô Trạng thái của form sửa và nút Mở khóa (gated `users.update`) | `users.ts:178-191`; `UserForm.tsx:260-273`; `UserDetailPage.tsx:149-171` | Operator mở khóa tài khoản Admin vừa khóa vì sự cố | PATCH đổi `status` cần `users.lock` (403); ẩn ô Trạng thái; Mở khóa cần `users.lock` |
| P0-3 | **"Kiểm tra lại" báo đã lưu sai (thành công giả, AC-09/PC-26)** — Users chỉ so `version`; Roles tìm theo tên, so mỗi quyền | `UserForm.tsx:77-81`; `RoleForm.tsx:50-58` | PATCH đổi email bị timeout, chưa commit; người khác sửa bản ghi → version đổi → form báo "Đã lưu", email mới mất | So các field đã gửi (`toRequestPatch(baseline, submitted)`) với bản server; Roles lấy theo `id`, so name+description+permissions (đã sort) |
| P0-4 | **Thao tác ở trang chi tiết và bulk gửi lại được khi đang chạy / chưa rõ kết quả** (PC-25, FM-18) | `UserDetailPage.tsx:66-179`; `ProductDetailPage.tsx:108`; `RoleDetailPage.tsx:97`; `UsersListPage.tsx:179-232` | Bấm Khóa → timeout → banner "chưa rõ" nhưng nút Khóa vẫn bật → gửi lần hai | `busy` + `disabled={busy \|\| unknown}` như `TransitionBar`; "Kiểm tra lại" thay câu "tải lại trang"; bulk unknown thì khóa thanh bulk |
| P0-5 | **Đổi quyền dựng lại router → có thể unmount shell, mất mọi draft** *(cần E2E)*; `permKey` không sort nên đổi thứ tự cũng dựng lại | `App.tsx:45-93` | Đang sửa dở; chu kỳ revalidate 15' hoặc admin đổi quyền → shell nháy trắng, draft mất | Router cố định trong phiên, kiểm quyền bằng guard trong route; ít nhất sort `permKey` và hỏi dirty guard trước khi dựng lại |
| P0-6 | **Không có `errorElement`** — lỗi tải chunk/lỗi render ngoài tab làm sập cả shell, hiện màn lỗi mặc định của React Router (không mã tham chiếu) | `App.tsx:72-88`; `registry/build.ts:65`; `KeepAlive.tsx:77` | Deploy bản mới, bấm sang module chưa tải → mất header, tab, draft | `errorElement` ở route gốc + từng route; bọc `<Outlet/>` bằng `ErrorBoundary`; `StatusPage` có mã tham chiếu và nút tải lại |
| P0-7 | **Ctrl/Cmd+S vượt nút Lưu đang khóa** (`requestSubmit` bỏ qua `disabled`) | `useSubmitHotkeys.ts:6-8`; `useEntityForm.ts:84` | Mở sửa đơn PO "Bị từ chối", không đổi gì, Ctrl+S → đơn về Nháp, mất lý do từ chối; Users gửi `{}` làm tăng version → 412 giả cho người khác | `run` bỏ qua khi edit && !dirty; hotkey bỏ qua khi nút submit disabled |
| P0-8 | **Server mock ghi mọi field client gửi (mass assignment), không kiểm enum** | `users.ts:171,181-191`; `products.ts:59,72-75` | `PATCH /api/users/u5 {"id":"u1","status":"x","version":"999"}` → 200, id trùng, vô hiệu If-Match | Allowlist field như `clean()` của PO; kiểm `status`, ngày, kiểu dữ liệu |

## P1 — Quan trọng

### RBAC
| # | Vấn đề | Vị trí | Hướng sửa |
|---|---|---|---|
| R1 | Trình soạn vai trò cho cấp quyền mà người sửa không có; nhật ký chỉ ghi `+N` | `roles.ts:11-121` | 403 khi thêm quyền ngoài tập quyền người gọi; ghi danh sách quyền thêm/bỏ |
| R2 | Không bảo vệ Administrator cuối cùng (xóa/khóa/đổi vai trò) | `users.ts:122-203` | 409 `LAST_ADMIN`; chặn tự khóa/tự hạ quyền |
| R3 | `users.export` chỉ chặn ở client; ai có `users.read` gom được toàn bộ, không có nhật ký xuất (PC-11) | `UsersListPage.tsx:259`; `DataGrid.tsx:283` | Endpoint export riêng guard `users.export` + audit; hoặc ghi giả định vào decisions |
| R4 | Mục "Cài đặt" trong menu người dùng luôn hiện; Operator/Viewer bấm → Forbidden | `Header.tsx:103-108` | Chỉ hiện khi có quyền |
| R5 | Route `/` không khai báo `overview.read` nhưng server đòi → vai trò tự tạo thiếu quyền gặp 403 ở tab cố định | `overview/manifest.ts`; `handlers/overview.ts:10` | Khai báo quyền cho route/nav hoặc bỏ guard server |

### Luồng, form, dữ liệu
| # | Vấn đề | Vị trí | Hướng sửa |
|---|---|---|---|
| U1 | Products, Roles, PO không có version/ETag → ghi đè im lặng (FM-25, AC-21); PO 409 `PO_NOT_EDITABLE` hiện như xung đột nhưng không có lối ra | `ProductForm.tsx`; `roles.ts:100-121`; `purchaseOrders.ts:241-263` | Thêm `version` + If-Match + 412; dùng lại khối xung đột của Users |
| U2 | Grid giữ dòng cũ khi truy vấn mới lỗi; vẫn chọn và thao tác hàng loạt trên dòng cũ được | `useGridData.ts:94-107`; `DataGrid.tsx:391-474` | Ẩn/khóa dòng và range khi `error` |
| U3 | Khi chưa rõ kết quả form vẫn sửa được (UX-05b); PO tạo mới không có "Kiểm tra lại" hay link đối chiếu (UX-05c) | `useEntityForm.ts:175`; `PurchaseOrderForm.tsx:64-74` | `<fieldset disabled>` khi unknown; Idempotency-Key/clientRef cho PO; link danh sách |
| U4 | Kiểm tra lại xong mà chưa lưu → banner biến mất, không có thông báo; prop `notSaved` có sẵn nhưng không dùng; lỗi kiểm tra bị nuốt bằng catch rỗng | `FormFeedback.tsx:79`; `useEntityForm.ts:131-141`; `TransitionBar.tsx:97-100` | Trả cờ `notSaved`/`checkFailed`, hiện Alert |
| U5 | Products sửa: "Kiểm tra lại" báo chưa lưu sai khi tồn kho `007` → `7` | `ProductForm.tsx:62-63` | So `toRequest(toForm(cur))` với `toRequest(v)` |
| U6 | Trang chi tiết Vai trò remount form khi refetch (`key` gồm `updatedAt`) → mất draft không cảnh báo | `RoleDetailPage.tsx:31-35,157` | Không đổi key khi dirty; báo "có bản mới hơn" |
| U7 | CSV: Excel mất số 0 đầu (`0000021813`), đọc sai `128.450` ở vùng vi-VN, cột enum xuất mã thô, watermark khác câu UX-15 | `grid/csv.ts:7-23`; `UsersListPage.tsx:263` | `="…"` cho cột mã; `exportValue` dịch nhãn; chốt chính sách decimal; câu watermark đúng spec |
| U8 | Dòng thời gian ở Tổng quan nhóm ngày theo UTC (lỗi đã sửa ở AuditTimeline nhưng sót ở đây) | `OverviewPage.tsx:82-90,323` | Dùng ngày theo `DEFAULT_TIME_ZONE` |
| U9 | Chưa có chính sách CSRF cho chế độ cookie (PC-04, Class M) — đang ngầm dựa vào preflight JSON | `api/client.ts:65-76`; `adapters/cookie-auth.ts` | Ghi giả định vào D-02; chỗ chèn header CSRF |
| U10 | Client hiện nguyên `message` server trả (UX-12) | `client.ts:93` | Chỉ map `code` → i18n |

### Khung ứng dụng
| # | Vấn đề | Vị trí | Hướng sửa |
|---|---|---|---|
| S1 | Back khi form dirty → "Lưu và đóng" → hộp thoại guard mở lại trong lúc đang lưu; lưu lần hai gây điều hướng sai *(cần E2E)* | `useWorkspace.ts:145-153,205-210` | Cờ `saving`, không tạo guard khi đang lưu |
| S2 | Ctrl+K mở bảng lệnh đè lên hộp thoại đăng nhập lại / guard → điều hướng khi UI đang khóa | `hotkeys.ts:50-66`; `CommandPalette.tsx:41` | Bỏ qua hotkey toàn cục khi có modal |
| S3 | Đăng nhập lại xong, các query lỗi 401 vẫn ở trạng thái lỗi | `session.tsx:208-211` | Refetch query lỗi sau reauth (không replay mutation) |
| S4 | Đăng xuất không hỏi khi còn form dirty / mutation chưa rõ kết quả (WS-05, WS-09) | `Header.tsx:110`; `session.tsx:184-194` | Xác nhận; chặn khi có pending |
| S5 | API client coi 2xx thân rỗng là lỗi mạng → mutation thành "chưa rõ kết quả" dù đã commit | `client.ts:77-78,104` | `res.text()` rỗng → undefined |
| S6 | Không khôi phục/reset vị trí cuộn khi chuyển tab, mở chi tiết | `AppShell.tsx:153-157` | Lưu `scrollTop` theo tab; tab mới về 0 |

### Trợ năng (WCAG 2.2 AA)
| # | Vấn đề | Vị trí | Hướng sửa |
|---|---|---|---|
| A1 | Focus rơi về `<body>` khi phần tử vừa bấm biến mất: đóng tab, xóa dòng PO, Khóa↔Mở khóa, bulk, chuyển trạng thái PO, nút phân trang bị `disabled` khi đang focus (2.4.3, UX-01) | `TabBar.tsx:54`; `PurchaseOrderForm.tsx:278`; `UserDetailPage.tsx:148`; `UsersListPage.tsx:189`; `TransitionBar.tsx`; `DataGrid.tsx:500-525` | Chuyển focus sang phần tử kế/heading; một nút đổi nhãn; `aria-disabled` cho phân trang |
| A2 | Overlay mở bằng state không có Trigger → đóng xong mất focus | `CommandPalette.tsx:65`; `GuardDialog.tsx:20`; `TabBar.tsx:68` | `useReturnFocus` + `onCloseAutoFocus` như `Dialog.tsx` |
| A3 | Select dùng `Controller` không nhận `ref` và `error` → link trong tóm tắt lỗi không focus, lỗi server cho role/category/taxRate không hiện ở field; PermissionPicker tương tự (FM-11) | `UserForm.tsx:246-287`; `ProductForm.tsx:134-160`; `PurchaseOrderForm.tsx:254`; `RoleForm.tsx:133` | Truyền `ref={field.ref}`, `error={…}`; nhóm quyền có `role=group` + `aria-describedby` |
| A4 | Ô lọc menu ở sidebar tắt outline, không có focus ring (2.4.7, DS-12) | `Sidebar.tsx:229-242` | `focus-within:outline-*` cho label |

## P2 — Nên sửa (tóm tắt)

- **RBAC:** người gửi duyệt PO chưa bị tính vào tách nhiệm vụ (cần chủ sản phẩm chốt); Báo cáo lộ số đếm nhật ký cho người không có `audit.read` (lệch chính sách với Tổng quan); guard chạy sau đọc body (401/403 thành 400/422); Cài đặt cá nhân bị gate bằng `settings.read`, `settings.update` không dùng.
- **Lưu trữ:** chế độ xem đã lưu và tùy chọn grid dùng chung giữa mọi người trên cùng trình duyệt (WS-11) — thêm `userId` vào key; `q` lên URL/sessionStorage mâu thuẫn với chính sách không lưu từ khóa ở saved views.
- **Luồng:** ID nội bộ (`u17`) trong kết quả bulk (UX-12); xóa từ trang chi tiết không có thông báo thành công; hộp thoại Hủy đơn có "Hủy" và "Hủy đơn" cạnh nhau; PO thiếu ngày giao chỉ biết khi gửi duyệt; notice "Đã lưu" hiện lại sau F5/Back; trang Thông báo kẹt ở trang rỗng và không giữ bộ lọc trên URL; saved view ghi đè/xóa không xác nhận; Hủy khi sửa Vai trò không làm gì; Products thiếu khối Hoạt động; lỗi từ chối/hủy làm mất lý do đã gõ; câu "trường bắt buộc" tiếng Nhật không khớp badge 必須; tab Quyền hiện chữ thô `export`; hủy hộp thoại "workspace đầy" nhảy sang tab cuối; breadcrumb làm mất bộ lọc list.
- **Dữ liệu:** mock so sánh datetime bằng chuỗi khi trộn `+07:00` và `Z`; sort tiền/decimal bằng `Number()`; tồn kho không giới hạn chữ số; ngày không tồn tại (`2027-02-31`) được nhận; PO-R03 tính "hôm nay" theo giờ trình duyệt; ảnh đại diện báo "lỗi hệ thống" khi thực ra chưa rõ kết quả; sửa/xóa sản phẩm không kiểm đơn mua hàng đang tham chiếu.
- **Khung:** GET treo ~30s mới báo lỗi, backoff không hủy được; đăng xuất lỗi mạng gây unhandled rejection; hotkey bỏ qua Shift và `e.repeat`; theme/ngôn ngữ không đồng bộ giữa cửa sổ; drawer mobile tự mở lại khi xoay máy; dưới 640px không có tìm kiếm toàn cục và bảng lệnh.
- **Trợ năng:** đổi route không chuyển focus/thông báo; popover Chế độ xem tràn mép trái ở 390px; trạng thái lỗi trong chuông thông báo là item disabled (không đọc được, tương phản ~2.8:1); `aria-rowcount` sai; ô grid bị cắt "…" không có cách xem đủ; live region mount cùng nội dung nên không được đọc; lỗi lý do từ chối không nhận focus; phím tắt một ký tự `?` `/` không tắt được (2.1.4); chữ cắt ở breadcrumb/tab/StatBox; Toast viewport tắt outline; trang không có `h1` khi loading/lỗi; tổng PO đọc lại sau mỗi phím; skeleton thay câu "Đang tải"; `aria-controls` trỏ panel chưa render; màu chart chỉ phân biệt bằng màu (chart-4 ~2:1); `bg-black/10` ngoài token; grid có ba tên truy cập trùng.

## Trạng thái sửa

### Đợt 1 (commit: 3f40686)

| Mục | Trạng thái |
|---|---|
| P0-1 | Đã sửa (3f40686): quyền `users.assign-role`; server chỉ cho gán vai trò ⊆ quyền người gán (cả vai trò cũ); form khóa ô Vai trò khi thiếu quyền và khóa các vai trò không gán được. **Cần chủ sản phẩm xác nhận** quyền này và chỉ Admin được cấp. |
| P0-2 | Đã sửa (3f40686): PATCH đổi `status` cần `users.lock` (403); ẩn ô Trạng thái; nút Mở khóa gated `users.lock`. **Cần xác nhận.** |
| P0-8 | Đã sửa (3f40686): allowlist field, kiểm kiểu/enum/ngày có thật ở Users và Products (mock). Roles/PO đã có allowlist riêng. |
| R1 | Đã sửa (3f40686): 403 `PERMISSION_NOT_GRANTABLE` khi thêm quyền ngoài quyền người gọi (tạo và sửa); UI khóa checkbox quyền không có; nhật ký ghi `+quyền, -quyền`. **Cần xác nhận.** |
| R2 | Đã sửa (3f40686): `LAST_ADMIN` / `SELF_PROTECT` cho xóa, khóa, đổi vai trò, cả bulk; trang chi tiết hiện câu giải thích (vi/ja/en). **Cần xác nhận.** |
| P0-3 | Đã sửa (3f40686): Users so field đã gửi (`isPatchApplied`); Roles lấy theo `id`, so name+mô tả+quyền sort (`isRoleApplied`). |
| U5 | Đã sửa (3f40686): Products so ở dạng request (`007` → `7`), sửa thì đọc theo `id`. |
| U4 | Đã sửa (3f40686): `useEntityForm` trả `notSaved`/`checkFailed`, `FormOutcome` hiện Alert, 4 form nối prop; TransitionBar có thông báo tương tự; bỏ catch nuốt lỗi. |

Test viết trước, **chưa chạy** (CLAUDE.md §6): `src/mocks/mocks.test.ts`, `src/modules/users/features/_shared/userFormModel.test.ts`, `src/modules/products/features/_shared/productFormModel.test.ts`, `src/modules/roles/features/_shared/roleFormModel.test.ts`, `src/modules/purchase-orders/features/detail/TransitionBar.test.tsx`, `src/app/forms.integration.test.tsx`, `tests/e2e/users-rbac.spec.ts`.

### Đợt 2 (commit: e1c74a2)

| Mục | Trạng thái |
|---|---|
| P0-4 | Đã sửa (e1c74a2): chi tiết Users/Products/Roles có `busy` (đang chạy hoặc chưa rõ kết quả thì khóa Khóa/Mở khóa/Xóa); Users có banner unknown + "Kiểm tra lại" (chỉ đọc) thay câu "tải lại trang"; bulk Users khóa thanh bulk khi đang chạy/unknown, đọc lại danh sách thì mở khóa. |
| P0-7 | Đã sửa (e1c74a2): hotkey bỏ qua khi nút Lưu disabled hoặc không có nút (chỉ xem); `useEntityForm({editing})` không gửi khi form sửa chưa dirty (trừ phase conflict). |
| P0-6 | Đã sửa (e1c74a2): `RouteError` (mã tham chiếu, nút Tải lại trang) làm `errorElement` ở route gốc (toàn màn) và từng route (vùng nội dung, shell + tab khác còn). |
| P0-5 | Đã sửa (e1c74a2): `permKey` sort; router dựng một lần/người dùng, quyền kiểm bằng guard trong route (`buildRegistry` option `guard`), menu/tab cố định đưa vào shell qua context. Tab của route vừa bị từ chối bị đóng theo WS-13 (draft của tab đó mất, có chủ đích). E2E `tests/e2e/audit-batch2.spec.ts`. |
| U1 | Đã sửa (e1c74a2): `version` + If-Match + 412 cho Products, Roles, Đơn mua hàng (mock và UI); khối xung đột dùng chung `ConflictResolver`; PO `PO_NOT_EDITABLE` (409) có lối ra "Xem đơn hiện tại". Thao tác chuyển trạng thái PO cũng tăng version. |
| U6 | Đã sửa (e1c74a2): bỏ `updatedAt` khỏi `key`; form sạch tự nạp bản mới, đang dirty thì giữ draft và báo "có bản mới hơn". |
| S1 | Đã sửa (e1c74a2): cờ `saving` trong `useWorkspace`, không dựng lại guard khi đang "Lưu và đóng". |
| S4 | Đã sửa (e1c74a2): đăng xuất từ header hỏi khi còn form dirty, chặn khi có pending (chỉ form đăng ký dirty store). **Cần xác nhận** hành vi. |

Test viết trước, **chưa chạy**: `src/mocks/mocks.test.ts` (3 test U1; các test PATCH cũ thêm If-Match), `src/foundation/enterprise/form/p07.test.tsx`, `src/foundation/platform/registry/guard.test.tsx`, `src/foundation/shell/RouteError.test.tsx`, `tests/e2e/audit-batch2.spec.ts`.

### Đợt 3 (commit: 6363a65)

| Mục | Trạng thái |
|---|---|
| A1 | Đã sửa: `useFocusRescue` (lưới an toàn về `<main>`); tab đóng chuyển focus sang tab kế; xóa dòng PO focus SKU dòng kế; Khóa/Mở khóa là một nút đổi nhãn; phân trang dùng `aria-disabled`; bulk/TransitionBar dùng lưới an toàn (về `<main>`, chưa vào đúng heading). |
| A2 | Đã sửa: `useReturnFocus` + `onCloseAutoFocus` cho CommandPalette, GuardDialog, hộp thoại workspace đầy. |
| A3 | Đã sửa: Select nhận `ref` + `error` (Users role/status/department, Products category/status, PO taxRate); PermissionPicker `forwardRef`, `role=group`, `aria-labelledby`, `aria-describedby` tới lỗi. |
| A4 | Đã sửa: `focus-within:outline-*` cho nhãn ô lọc sidebar (như ô tìm ở Header). |
| P2 a11y đã sửa | focus vào `<main>` khi đổi route; `aria-rowcount` (+hàng tiêu đề) và `aria-rowindex`; `aria-controls` Tabs chỉ khi panel render; chuông thông báo: trạng thái lỗi/đang tải/rỗng là chữ đọc được thay item disabled; Toast viewport có focus ring; `bg-black/10` thành `bg-scrim/20`; tổng PO đọc debounce 1s (bỏ `aria-live` trên dl và `<output>` từng dòng); lỗi lý do PO nhận focus; skeleton có chữ "Đang tải" (`role=status`); tên grid: bỏ `aria-label` thừa ở `<section>` (còn 2 tên: vùng cuộn và caption); popover Chế độ xem không tràn trái ở < 640px (`max-sm:fixed`). |
| P2 a11y không sửa | Phím tắt `?` `/` (2.1.4): cần công tắc/đổi phím, chờ chủ sản phẩm. Chữ cắt breadcrumb/tab/StatBox và ô grid cắt "…": cần quyết định thiết kế (tooltip/wrap). Màu chart chỉ phân biệt bằng màu, chart-4 ~2:1: đổi token và thêm mẫu/nhãn là việc thiết kế. Trang không `h1` khi loading/lỗi: cần tiêu đề theo từng trang. Live region mount cùng nội dung: cần xử lý từng chỗ, chưa có ca tái hiện chắc chắn. |

Test viết trước, **chưa chạy**: `src/foundation/shell/useFocusRescue.test.tsx`, `src/foundation/shell/workspace/TabBar.test.tsx`, `src/foundation/shell/CommandPalette.test.tsx` (A2, A4), `src/foundation/ui/input/Select.a11y.test.tsx`, `src/modules/roles/features/_shared/PermissionPicker.a11y.test.tsx`, `DataGrid.test.tsx` (phân trang, rowcount; test cũ "Prev disabled" đổi sang `aria-disabled`), `Tabs.test.tsx`, `TransitionBar.test.tsx`.

### Đợt 4 (commit: xem `git log`, "Đợt 4")

| Mục | Trạng thái |
|---|---|
| R3 | Đã ghi giả định (chưa đổi code): export chạy ở client trên trang đang xem; backend thật phải có endpoint export guard `users.export` + nhật ký xuất. **Cần xác nhận** (decisions.md). |
| R4 | Đã sửa: menu người dùng chỉ hiện Cài đặt khi menu có route `/settings` (tức có `settings.read`). |
| R5 | Đã sửa: route và menu Tổng quan khai báo `overview.read`, vai trò thiếu quyền không còn tab cố định gây 403. |
| U2 | Đã sửa: truy vấn mới lỗi thì grid không giữ dòng cũ, đếm chọn về 0, không xuất/bulk trên dữ liệu cũ. |
| U3 | Đã sửa: `<fieldset disabled>` ở 4 form khi chưa rõ kết quả (banner và nút Kiểm tra lại nằm ngoài); tạo PO gửi `Idempotency-Key`, mock trả lại đơn cũ nếu trùng, có "Kiểm tra lại" tra theo khóa (`/purchase-orders/by-ref/:ref`). Link đối chiếu danh sách chưa thêm (Kiểm tra lại thay thế). |
| U7 | Đã sửa: mã toàn chữ số bắt đầu bằng 0 hoặc từ 12 chữ số và decimal có phần thập phân xuất `="…"`; `exportValue` cho cột enum (Users); watermark đúng câu UX-15. **Cần xác nhận** chính sách decimal. |
| U8 | Đã sửa: dòng thời gian Tổng quan nhóm ngày theo `DEFAULT_TIME_ZONE`. |
| U9 | Đã ghi giả định D-02 và thêm chỗ chèn `authHooks.csrfHeaders` (gắn cho mutation). Chưa có backend nên chưa đặt giá trị. **Cần xác nhận.** |
| U10 | Đã sửa: client bỏ `message` của server, chỉ dùng câu theo nhóm lỗi hoặc map `code`. |
| S2 | Đã sửa: hotkey không có `within` bị bỏ qua khi có `[role=dialog]`/`[role=alertdialog]`. |
| S3 | Đã sửa: sau đăng nhập lại, query đang lỗi được tải lại (`onReauthenticated`); mutation không replay. |
| S5 | Đã sửa: 2xx thân rỗng là thành công (undefined). |
| S6 | Đã sửa: `useTabScroll` nhớ `scrollTop` theo tab; tab mới về 0. |
| P2 RBAC | Đã sửa: Báo cáo ẩn `actionsByType` khi thiếu `audit.read` (cần xác nhận); guard chạy trước đọc body ở users bulk và PO transition; người gửi duyệt PO bị tính tách nhiệm vụ (cần xác nhận). Không sửa: `settings.read/update` (chờ chốt phạm vi Cài đặt cá nhân). |
| P2 lưu trữ | Đã sửa: khóa `eaf.grid.<userId>.<gridId>` cho tùy chọn grid và chế độ xem. Không sửa: `q` trên URL (đã không lưu vào sessionStorage nhờ `persistable`; saved view không chứa `q`). |
| P2 luồng | Đã sửa: bulk hiện mã + tên thay ID; thông báo Đã lưu/Đã xóa hiện một lần (F5/Back không lặp) và có thông báo sau xóa từ trang chi tiết; Hủy đơn/Từ chối dùng nút "Quay lại" thay "Hủy"; giữ lý do đã gõ khi lỗi; Thông báo: bộ lọc và trang trên URL, lùi khỏi trang rỗng; xác nhận xóa/ghi đè chế độ xem; Hủy khi sửa Vai trò bỏ draft; câu bắt buộc tiếng Nhật khớp badge 必須; hủy "workspace đầy" quay về tab trước đó; breadcrumb giữ bộ lọc của tab đang mở. Không sửa: PO thiếu ngày giao (đã báo lỗi ở đúng ô khi gửi duyệt, PO-R03); Products thiếu khối Hoạt động (UI ngoài thiết kế); tab Quyền hiện chữ thô `export` (không tái hiện bằng đọc code: key `action.export` đủ vi/ja/en, cần E2E). |
| P2 dữ liệu | Đã sửa (mock): so datetime theo thời điểm, decimal bằng BigInt, tồn kho tối đa 9 chữ số (mock và form), ngày không tồn tại bị từ chối ở PO, "hôm nay" PO-R03 theo múi giờ nghiệp vụ, avatar chưa rõ kết quả hiện thông báo "chưa rõ" và đọc lại ảnh. Không sửa: chặn sửa/xóa sản phẩm đang bị PO tham chiếu (thiết kế PO đã xử lý sản phẩm không còn tồn tại; chặn là quy tắc mới, cần chủ sản phẩm). |
| P2 khung | Đã sửa: GET timeout không retry và backoff hủy được; đăng xuất lỗi mạng không còn unhandled rejection; hotkey tính Shift và bỏ `e.repeat`; theme/ngôn ngữ đồng bộ giữa cửa sổ (sự kiện `storage`); drawer mobile đóng khi rời mobile. Không sửa: không có tìm kiếm/bảng lệnh dưới 640px (thêm UI ngoài thiết kế, mobile chỉ bắt buộc đăng nhập/danh sách/chi tiết). |

Test viết trước, **chưa chạy**: `tests/e2e/audit-batch4.spec.ts`, `src/mocks/mocks.test.ts` (idempotency, 403 trước 400/422, báo cáo audit, người gửi duyệt, nhãn bulk, stock/ngày, sort thời điểm), `src/mocks/handlers/compare.test.ts`, `src/foundation/platform/api/client.test.ts`, `src/foundation/platform/hotkeys.test.tsx`, `src/foundation/platform/useFlashNotice.test.tsx`, `src/foundation/platform/auth/session.test.tsx` (S3), `src/foundation/enterprise/grid/csv.test.ts`, `useGridData.test.tsx` (U2), `views.test.ts`, `src/foundation/shell/Header.test.tsx` (R4), `useFocusRescue.test.tsx` (S6), `src/foundation/design-system/theme.test.ts`, `src/modules/overview/OverviewPage.test.tsx` (U8, R5), `src/modules/notifications/features/NotificationsPage.test.tsx`, `src/modules/account/features/main/AvatarField.test.tsx`. Test cũ đổi vì hành vi đổi: `csv.test.ts` (decimal/mã 0 đầu), `tests/e2e/export-csv.spec.ts` và `step37.spec.ts` (câu watermark), `saved-views.spec.ts` (khóa theo userId, xác nhận xóa).

## Thứ tự sửa đề xuất

1. **Đợt 1 — bảo mật & thành công giả:** P0-1, P0-2, P0-8, R1, R2, P0-3, U5, U4.
2. **Đợt 2 — chống gửi trùng & mất dữ liệu:** P0-4, P0-7, P0-6, P0-5 (kèm E2E xác nhận), U1, U6, S1, S4.
3. **Đợt 3 — trợ năng P1:** A1–A4, rồi các mục a11y P2 có WCAG.
4. **Đợt 4 — còn lại:** R3–R5, U2, U3, U7–U10, S2, S3, S5, S6, P2.

Mỗi đợt viết test tái hiện lỗi trước (TDD), chạy khi người dùng cho phép (CLAUDE.md §6).

## Chưa kiểm
- Chưa chạy app/test/axe/trình duyệt; các mục *(cần E2E)* là suy luận.
- Chưa tính đủ tương phản mọi cặp token; chưa rà dependency (SEC-05) và CSP.
- Đọc lướt: Login/Forgot/Reauth, Settings, ma trận Vai trò, phần widget Tổng quan.
- Thông điệp lỗi mock hard-code tiếng Việt (giới hạn của mock, không đánh giá).

## Bổ sung sau rà độc lập (chưa chạy test)
- U1 E2E đổi sang một page (MSW có DB riêng mỗi page, tạo xung đột bằng PATCH trong page); `step36` và `grid` (AC-35 đo thẻ `<section>` ngoài, vì landmark tên "Danh sách khách hàng" nằm ở vùng cuộn bên trong, đặt lại trên `<section>` sẽ trùng tên truy cập).
- P0-4 "Kiểm tra lại": `refetch` không ném lỗi nên coi lỗi là `checkFailed` (`statusCheck.ts`), nút vẫn khóa.
- CSV: chỉ bọc `="…"` khi decimal khớp số; chuỗi khác đi qua kiểm công thức.
- Hotkey: chỉ `[role=dialog|alertdialog][aria-modal=true]` chặn phím tắt (đã thêm `aria-modal` cho Dialog/AlertDialog/Drawer/Guard/TabBar); Ctrl+K đóng được bảng lệnh.
- PO: khóa idempotency là state, đổi khóa sau khi chắc chắn chưa lưu; `useLatestOnConflict` ghi `console.warn` thay vì nuốt lỗi.
