# Enterprise Admin Foundation (EAF)
## Đặc tả hợp nhất — v1.6 Draft

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | EAF-SPEC |
| Phiên bản | 1.6 Draft |
| Ngày | 2026-12-21 |
| Trạng thái | Draft — chờ phê duyệt |
| Phạm vi | Frontend foundation; reference app đã dựng trên mock (xem §1.3.1), chưa nối backend thật |
| Thay thế | v1.5 Draft (2026-12-21). Tên file giữ `EAF-Specification-v1.3.md` để không gãy liên kết |
| Ngôn ngữ chuẩn | Tiếng Việt; thuật ngữ kỹ thuật giữ nguyên tiếng Anh |

### Lịch sử phiên bản

| Phiên bản | Ngày | Tác giả | Nội dung |
|---|---|---|---|
| 1.0 Draft | 2026-12-18 | — | Bản hợp nhất đầu tiên |
| 1.1 Draft | 2026-12-18 | — | Chuẩn hóa ID/Class, sửa mâu thuẫn nội tại, bổ sung đồng bộ đa cửa sổ, unknown outcome, timezone, governance; xem Phụ lục C |
| 1.2 Draft | 2026-12-18 | — | Bộ token đầy đủ (trạng thái tương tác, disabled, grid, overlay, focus ring, chart, mock), quy tắc UX trình bày (độ dài chữ, timing, form, microcopy, định dạng locale, phím tắt, nhãn mock); xem Phụ lục D |
| 1.3 Draft | 2026-12-18 | — | Nguyên tắc chống UI/UX dư thừa và checklist rà soát; quy tắc độ rộng vùng nội dung; xem Phụ lục E |
| 1.4 Draft | 2026-12-20 | — | Nhận diện V2 kiểu AdminLTE thay "sổ sách" (§3.0); nới UX-17 và checklist §2.2.5; header được có ô tìm kiếm (SH-02). Lý do: người dùng chọn phương án A (nới mạnh) sau phản hồi "EAF quá sơ sài"; xem `docs/superpowers/specs/2026-12-20-eaf-v2-adminlte-redesign-design.md` |
| 1.5 Draft | 2026-12-21 | — | Gỡ mâu thuẫn nội tại: §3.1 đồng bộ với `tokens.json` và §3.0; phạm vi reference app theo thực tế; checklist §2.2.5 và AC-34 viết lại theo v1.4; baseline heap RES-01/AC-18; yêu cầu RA-01…RA-08 và AC-36…AC-40 cho phần P1 đã dựng; xem Phụ lục F |
| 1.6 Draft | 2026-12-21 | — | Giao diện mềm hơn theo yêu cầu chủ dự án: V2-02 đổi thang bo góc 6/10/14 và bóng tỏa nhẹ; thêm V2-08 (chuyển trạng thái êm); V2-01 ô số thành Card với ô icon màu |

### Phê duyệt

| Vai trò | Họ tên | Phạm vi phê duyệt | Ngày | Kết quả |
|---|---|---|---|---|
| Product Owner | _TBD_ | Phạm vi, ưu tiên, acceptance (§1, §10, §11) | | |
| Tech Lead / Architect | _TBD_ | Kiến trúc, platform core, NFR (§6–§9) | | |
| UX/UI Lead | _TBD_ | UX, design system, accessibility (§2–§3) | | |
| Security reviewer | _TBD_ | Auth, tenant, dữ liệu nhạy cảm (§6.2, SEC-xx) | | |
| QA Lead | _TBD_ | Chiến lược kiểm chứng, evidence (§9) | | |

---

## 0. Quy ước tài liệu

### 0.1 Mức bắt buộc (Class)

| Class | Ý nghĩa | Hệ quả khi không đạt |
|---|---|---|
| **M** — MUST | Điều kiện nghiệm thu khi capability thuộc scope của release | Chặn release bị ảnh hưởng |
| **S** — SHOULD | Mục tiêu; được phép lệch nếu có đánh giá rủi ro ghi nhận | Cần risk assessment và quyết định của Tech Lead |
| **C** — CONDITIONAL | Trở thành **M** khi điều kiện kích hoạt được ghi rõ xảy ra | Như M khi đã kích hoạt; N/A khi chưa |
| **MAY** | Tùy chọn | Không ảnh hưởng nghiệm thu |

Quy tắc mặc định: requirement không ghi Class là **M** trong phạm vi capability của nó. Giá trị có ghi "(đề xuất)" là tham số mặc định có thể cấu hình; bản thân requirement vẫn theo Class.

### 0.2 Ưu tiên delivery

P0 = MVP, P1 = mở rộng enterprise, P2 = chỉ khi có use case biện minh. Priority **độc lập** với Class: một requirement P1 có Class M nghĩa là bắt buộc khi P1 được đưa vào scope.

### 0.3 Hệ thống mã requirement

| Tiền tố | Nhóm | Mục |
|---|---|---|
| SH | Shell & layout | §2.1 |
| UX | Hành vi tương tác, feedback | §2.2 |
| WS | Hybrid Workspace | §2.3 |
| DS | Design system | §3 |
| DG | Data Grid | §4 |
| FM | Form system | §5 |
| PC | Platform core | §6 |
| AR | Frontend architecture | §7 |
| DI/REL/REC/SEC/A11Y/UXQ/OBS/MAINT/SCALE/COMP/I18N/RES/PERF | Phi chức năng | §8 |
| RA | Reference app P1 đã dựng | §6.6 |
| AC | Acceptance scenario | §9 |
| D | Quyết định mở | §11 |

Mỗi ID là duy nhất trong toàn tài liệu. ID đã cấp không tái sử dụng; requirement bị bỏ được đánh dấu *Withdrawn*.

### 0.4 Thuật ngữ

| Thuật ngữ | Định nghĩa |
|---|---|
| Workspace | Tập tab nghiệp vụ đang mở trong một phiên trình duyệt; **không** phải ranh giới bảo mật |
| Browser window | Một tab/cửa sổ trình duyệt chạy EAF; nhiều window có thể cùng một session |
| Tab identity | Khóa định danh duy nhất của workspace tab (WS-02) |
| Draft | Giá trị form chưa được server xác nhận |
| Baseline | Giá trị gốc dùng để tính dirty, cập nhật từ canonical server response |
| Unknown outcome | Mutation đã gửi nhưng client không biết server đã commit hay chưa (timeout, mất kết nối sau gửi) |
| Tenant | Ranh giới cô lập dữ liệu; Organization là đơn vị nghiệp vụ bên trong tenant |
| Availability | Module enabled ∧ feature enabled ∧ permission granted |
| Eligibility | Điều kiện nghiệp vụ của một bản ghi cụ thể (ví dụ: PO đã duyệt thì không sửa) |
| Adapter | Lớp hiện thực hợp đồng core cho một backend/IdP cụ thể |

---

## 1. Quyết định chiến lược và phạm vi

### 1.1 Mười định hướng chiến lược (đã thống nhất)

| # | Định hướng | Diễn giải ràng buộc |
|---|---|---|
| 1 | Enterprise Admin Platform | Foundation tái sử dụng cho ERP, CRM, SaaS, AI Platform; không phải sản phẩm nghiệp vụ cụ thể |
| 2 | React + TypeScript + Tailwind CSS | Stack bắt buộc; thư viện khác là ứng viên (§7.4) |
| 3 | Hybrid Workspace | URL là nguồn sự thật điều hướng; tab đa nhiệm là lớp quản lý phía trên router |
| 4 | Modern Enterprise Balanced | Mật độ thông tin cao nhưng đọc được; mặc định density standard, không trang trí thừa |
| 5 | Headless + Owned Components | Hành vi từ headless library (Radix/TanStack); markup, style, API component do dự án sở hữu |
| 6 | Adaptive Enterprise Data Grid | Một grid core, ba profile Standard/Advanced/Spreadsheet bật theo nhu cầu |
| 7 | Hybrid Enterprise Form System | Composition-first; schema renderer giới hạn dùng chung core, không hai engine |
| 8 | Modular Enterprise Platform Core | Auth, permission, registry, API, i18n, preferences qua contract + adapter |
| 9 | Modular Hybrid Architecture | Modular monolith, feature-first; không microfrontend |
| 10 | Risk-based Enterprise Quality | Kiểm chứng theo rủi ro; không chỉ tiêu coverage tuyệt đối |

Mười định hướng đã được thống nhất. Mọi requirement chi tiết trong tài liệu này là baseline **chờ phê duyệt**.

### 1.2 Tầm nhìn sản phẩm

Foundation desktop-first, hỗ trợ VI/JA/EN, không phụ thuộc kiểu API cụ thể. Persona: Administrator (quản trị), Manager (giám sát), Operator (xử lý nghiệp vụ), Viewer (chỉ đọc). Quyền thực tế do backend cung cấp; **không** suy diễn từ tên role.

Tiêu chí thành công:
1. Thêm module nghiệp vụ mà không sửa shell (SCALE-01).
2. Hoàn thành CRUD an toàn: đúng bản ghi, không gửi trùng, không mất dữ liệu.
3. Phục hồi được sau lỗi thông thường mà không mất draft.

### 1.3 Phạm vi baseline

| Capability | P0 (MVP) | P1 | P2 / Conditional |
|---|---|---|---|
| Shell | Sidebar, header, route, breadcrumb, workspace tabs, drawer | Favorites, recent, command palette, global search | Split screen |
| UI | Tokens, light/dark/system, owned controls, VI/JA/EN | White-label mở rộng, chart nâng cao | Theme editor |
| Grid | Standard profile, server query, selection, density, visibility; page size ≤100 | Advanced filter, pin, resize, saved views, aggregation, virtualization, page size 200, import/export | Spreadsheet, range, clipboard, undo |
| Form | Composition, CRUD, validation, dependency, draft in-memory | Master-detail, wizard, upload, server draft, schema renderer giới hạn | Runtime custom field, schema migration, autosave |
| Core | Bootstrap, auth adapter, permission, session, registry, API, preferences, error diagnostics, đồng bộ đa cửa sổ | Tenant, notification, audit viewer, feature flags, external telemetry | Background job UI, remote configuration |
| Reference app | Overview, Users CRUD, Product list, Settings, component examples | Roles editor, Purchase Orders, Reports, Audit viewer | Theo use case |

### 1.4 Ngoài phạm vi

IdP, backend ERP, monitoring platform, Excel clone, microfrontend, plugin marketplace, workflow engine, thực thi code từ xa, drag-drop form builder, offline-first. Không yêu cầu 100% coverage hay zero findings.

#### 1.3.1 Phạm vi reference app đã dựng (v1.5)

Bảng trên là phạm vi của **foundation**. Reference app, theo yêu cầu của người dùng qua các bản v1.3.1 và v1.4, đã dựng thêm các mục P1 dưới đây. Tất cả chạy trên mock; quyền do mock backend trả về; quy tắc nghiệp vụ là giả định chờ Product Owner xác nhận (D-01, D-09).

| Nhóm | Màn hình | Quyền | Yêu cầu |
|---|---|---|---|
| Sản phẩm | Danh sách, chi tiết, tạo, sửa, xóa | `products.*` | DG, FM |
| Hồ sơ của tôi | `/account`: thông tin, ảnh đại diện, hoạt động, quyền | mọi người đã đăng nhập | FM-24 |
| Vai trò và quyền | Ma trận, tạo/sửa/xóa vai trò tự tạo, gán vai trò | `roles.*`, `users.assign-role` | PC-09, RA-06 |
| Nhật ký hoạt động | `/audit` chỉ đọc | `audit.read` | PC-31 |
| Thông báo | Chuông ở header, `/notifications` | mọi người đã đăng nhập | PC-30, RA-03 |
| Tìm kiếm, bảng lệnh | Ô tìm ở header, `/search`, Ctrl/Cmd+K | theo quyền từng loại bản ghi | RA-01, RA-02 |
| Yêu thích, gần đây | Sidebar và bảng lệnh | theo quyền từng bản ghi | RA-04 |
| Báo cáo | `/reports` | `reports.read` | DS-10, RA-05 |
| Đơn mua hàng | Danh sách, chi tiết, tạo/sửa master-detail, vòng đời duyệt | `purchase-orders.*` | FM-21, RA-07 |
| Grid nâng cao | Xuất CSV trang hiện tại, chế độ xem đã lưu | `<resource>.export` | DG-17, DG-08, RA-08 |

Chưa dựng và vẫn ngoài phạm vi: multi-tenant, feature flag, import, virtualization, inline edit, wizard, schema renderer, split screen, mọi mục P2.

Reference app P0 dùng mock API, được **gắn nhãn hiển thị rõ** là mock. Production release cần tích hợp thật theo contract được phê duyệt (D-03).

---

## 2. Kiến trúc UX

### 2.1 Shell và layout

**Kích thước theo breakpoint**

| Breakpoint | Sidebar | Header | Workspace tabs | Drawer | Form | Grid |
|---|---|---|---|---|---|---|
| Desktop ≥1280px | 248px / 64px collapsed | 56px | 36px | Side 400/560/720px | Theo layout | Đầy đủ |
| Tablet 768–1279px | Collapsed mặc định | 56px | Scroll ngang | Overlay | Theo layout | Scroll nội bộ |
| Mobile 320–767px | Overlay | 56px | Workspace switcher | Fullscreen | Một cột | Scroll nội bộ |

Spacing desktop: content padding 24px, section gap 24px, control gap 16px.

**Wireframe desktop** (`[P1]` = chỉ hiển thị khi capability P1 được bật)

```text
+------------------+------------------------------------------------------------+
| Brand            | [Search P1]            MOCK  Language Theme [Bell P1] User |
| [Tenant P1]      |                                                            |
|------------------+------------------------------------------------------------|
| Workspace        | Overview | Users x | Purchase orders x | Edit supplier *    |
| Business modules +------------------------------------------------------------+
| Administration   | Breadcrumb                                                 |
|                  | Page title / description                     Page actions |
|                  | View tabs / Search / Filters / Active conditions          |
|                  | +--------------------------------------+-----------------+ |
|                  | | Primary content / Data Grid          | Context panel   | |
|                  | |                                      | Details / Edit  | |
|                  | +--------------------------------------+-----------------+ |
|                  | Pagination / Form action bar                               |
| [Menu filter]    | Footer (phiên bản, môi trường)                             |
+------------------+------------------------------------------------------------+
```

| ID | Requirement | Class | Pri |
|---|---|---|---|
| SH-01 | Sidebar sinh từ module registry, lọc theo availability, active state theo URL, tối đa 3 cấp (đề xuất), scroll độc lập, tooltip khi collapsed | M | P0 |
| SH-02 | Header chỉ chứa global action. Hành động CRUD thuộc page header. Từ v1.4 header có ô tìm kiếm mở command palette / global search (P1) | M | P0 |
| SH-03 | Page anatomy: breadcrumb (ẩn ở Tổng quan), header, navigation tùy chọn, toolbar, primary content, footer. Breadcrumb nằm trong vùng nội dung, không nằm trong header toàn cục (v1.4) | M | P0 |
| SH-04 | Page pattern chuẩn: dashboard, list, detail, form, master-detail, workflow, settings, report | S | P0 |
| SH-05 | Không chuyển bảng ERP thành card trên màn nhỏ nếu làm mất khả năng đối chiếu. Không scroll ngang toàn trang trừ ngoại lệ có chủ đích và được ghi nhận | M | P0 |
| SH-06 | **Độ rộng vùng nội dung**: trang list, grid, dashboard, report chiếm **100%** chiều rộng còn lại sau sidebar, chỉ có padding 24px; không đặt `max-width` cho container trang. Giới hạn độ rộng chỉ áp dụng *bên trong* cho khối văn bản dài hoặc form thưa (tối đa ~960px, căn trái), không bao giờ cho cả trang | M | P0 |

### 2.2 Hành vi tương tác và feedback

| ID | Requirement | Class | Pri |
|---|---|---|---|
| UX-01 | Chọn container: full page cho nghiệp vụ phức tạp; drawer 400/560/720px cho quick view/edit; dialog cho quyết định ngắn; popover cho control phụ. Không lồng drawer. Confirmation trên drawer chỉ khi cần, focus trả về đúng điểm kích hoạt | M | P0 |
| UX-02 | Modal trap focus; panel non-modal không trap. Escape và click ngoài đều đi qua dirty guard | M | P0 |
| UX-03 | Mỗi nhóm hành động có tối đa một primary button; secondary dạng outline; destructive có xác nhận tương xứng rủi ro (xác nhận đơn giản → nhập tên đối tượng với hành động không thể hoàn tác) | M | P0 |
| UX-04 | Bộ trạng thái chuẩn: loading (skeleton), empty data, no results (khác empty data), inline validation, persistent error, partial failure, offline, forbidden, session expired, conflict, **unknown outcome** (UX-05) | M | P0 |
| UX-05 | **Unknown outcome pattern**: (a) banner persistent cảnh báo "Chưa xác định được kết quả", không dùng toast; (b) form chuyển read-only, giữ nguyên draft; (c) hành động khả dụng: *Kiểm tra lại* (gọi status lookup nếu adapter hỗ trợ, hoặc refetch bản ghi), *Mở bản ghi/danh sách* để đối chiếu, *Sao chép mã tham chiếu* (correlation ID); (d) **không** có nút "Gửi lại" trừ khi adapter khai báo idempotency key; (e) khi xác định được kết quả → chuyển sang Saved hoặc Submit failed tương ứng | M | P0 |
| UX-06 | Toast chỉ cho phản hồi ngắn, không cần hành động. Lỗi cần xử lý không tự biến mất | M | P0 |

### 2.2.1 Quy tắc trình bày

| ID | Requirement | Class | Pri |
|---|---|---|---|
| UX-07 | **Độ dài chữ đa ngôn ngữ**: thiết kế với chuỗi tiếng Việt dài hơn tiếng Anh ~30% và chuỗi JA ngắn hơn ~30%. Menu sidebar, tiêu đề tab, header cột grid, breadcrumb: một dòng, cắt bằng dấu "…", hiện đủ nội dung qua tooltip và accessible name. Nút bấm **không bao giờ bị cắt chữ**: label phải ngắn (≤3 từ VI), nút tự giãn chiều rộng. Không đặt chiều rộng cố định cho chữ | M | P0 |
| UX-08 | **Timing loading**: chỉ hiện skeleton/spinner nếu chờ >300ms; một khi đã hiện thì giữ tối thiểu 500ms để tránh nhấp nháy. Nút đang loading (DS-07) không áp dụng độ trễ, chặn submit ngay lập tức | M | P0 |
| UX-09 | **Toast**: success 4s, info 6s; warning và error **không** dùng toast (dùng Alert/banner persistent). Tối đa 3 toast hiển thị cùng lúc, mới nhất ở trên. Dừng đếm giờ khi hover hoặc focus. Toast dùng `aria-live="polite"`; lỗi chặn thao tác dùng `role="alert"` | M | P0 |
| UX-10 | **Bố cục form**: label đặt trên field là mặc định. Label bên trái chỉ cho form master dày đặc ở desktop ≥1280px, và không dùng khi locale là `vi` nếu label dài hơn cột. Đánh dấu bắt buộc: locale `vi`/`en` dùng dấu `*` màu danger kèm chú thích "* Bắt buộc" ở đầu form; locale `ja` dùng badge `必須` (cấu hình được về `*`). Luôn kèm `aria-required`. Không đánh dấu field tùy chọn | M | P0 |
| UX-11 | **Lỗi field**: hiển thị ngay dưới field, gồm icon + text màu `danger-fg`, liên kết bằng `aria-describedby`; viền field đổi sang `status-border-danger`. Không chỉ đổi màu viền | M | P0 |
| UX-12 | **Microcopy** (xem §2.2.2): giọng văn trung tính, trực tiếp, lịch sự; tiếng Nhật dùng thể です/ます. Nút trong dialog xác nhận phải là động từ + đối tượng ("Xóa người dùng"), không dùng "OK/Có/Không". Thông báo lỗi gồm: điều gì xảy ra → cách khắc phục → mã tham chiếu (correlation ID) nếu là lỗi hệ thống. Không đổ lỗi cho người dùng, không hiển thị mã kỹ thuật thô | M | P0 |
| UX-13 | **Định dạng theo locale** (xem bảng §2.2.3): locale chỉ đổi cách hiển thị; precision tiền tệ theo mã tiền tệ (VND 0, JPY 0, USD 2), không theo locale. Cấu hình dấu phân cách có thể ghi đè theo tenant | M | P0 |
| UX-14 | **Phím tắt**: không ghi đè phím của trình duyệt/hệ điều hành (Ctrl/Cmd+W/T/N/L/R/Tab, F5, Ctrl+PgUp/PgDn). Không dùng phím tắt một ký tự khi focus đang ở ô nhập liệu; không kích hoạt phím tắt khi IME đang composition. Danh sách chuẩn ở §2.2.4; module thêm phím tắt phải đăng ký qua registry để phát hiện xung đột | M | P0 |
| UX-15 | **Nhãn dữ liệu mock**: khi adapter là mock, header hiển thị badge cố định "MOCK DATA" (token `mock-*`), không tắt được; tiêu đề trang trình duyệt có tiền tố `[MOCK]`; file export có dòng watermark đầu tiên "MOCK DATA — không dùng cho nghiệp vụ" | M | P0 |
| UX-16 | **Phản hồi tương tác**: mọi control tương tác có trạng thái hover, pressed, focus-visible phân biệt được. Ở dark mode, nút primary khi hover đổi màu nền **và** có viền sáng 1px (`primary-hover-ring`) vì chênh lệch màu nền đơn thuần quá thấp | M | P0 |
| UX-17 | **Không UI/UX dư thừa**: mọi thành phần trên màn hình phải trả lời được câu hỏi "người dùng cần cái này để làm gì *ngay lúc này*?". Không đạt thì bỏ. Áp dụng checklist §2.2.5 khi thiết kế và khi review. Từ v1.4: dashboard và trang chi tiết được nhiều khối theo V2-05 | M | P0 |

### 2.2.2 Mẫu microcopy

| Tình huống | VI | JA | EN |
|---|---|---|---|
| Dialog xóa — tiêu đề | Xóa người dùng "{name}"? | ユーザー「{name}」を削除しますか？ | Delete user "{name}"? |
| Dialog xóa — mô tả | Thao tác này không thể hoàn tác. | この操作は元に戻せません。 | This action can't be undone. |
| Dialog xóa — nút | Xóa người dùng / Hủy | 削除する / キャンセル | Delete user / Cancel |
| Rời form dirty | Bạn có thay đổi chưa lưu. | 保存されていない変更があります。 | You have unsaved changes. |
| Rời form dirty — nút | Tiếp tục sửa / Bỏ thay đổi / Lưu và đóng | 編集を続ける / 変更を破棄 / 保存して閉じる | Keep editing / Discard / Save and close |
| Empty data | Chưa có người dùng nào. | ユーザーはまだいません。 | No users yet. |
| No results | Không có kết quả phù hợp với bộ lọc. | 条件に一致する結果はありません。 | No results match your filters. |
| Lỗi hệ thống | Không thể lưu do lỗi hệ thống. Vui lòng thử lại sau. Mã tham chiếu: {id} | システムエラーのため保存できませんでした。しばらくしてから再度お試しください。参照コード: {id} | Couldn't save due to a system error. Please try again later. Reference: {id} |
| Unknown outcome | Chưa xác định được kết quả lưu. Hãy kiểm tra lại trước khi thao tác tiếp. | 保存結果を確認できませんでした。続行する前に確認してください。 | We couldn't confirm whether this was saved. Check before continuing. |
| Forbidden | Bạn không có quyền truy cập trang này. | このページへのアクセス権限がありません。 | You don't have access to this page. |

Bản dịch JA cần người bản ngữ duyệt trước khi phê duyệt (gắn vào D-07).

### 2.2.3 Ví dụ định dạng theo locale

| Loại | `vi` | `ja` | `en` |
|---|---|---|---|
| Date-only | 18/12/2026 | 2026/12/18 | 18 Dec 2026 *(tránh MM/dd gây nhầm)* |
| Datetime | 18/12/2026 13:15 (GMT+7) | 2026/12/18 15:15 (JST) | 18 Dec 2026, 13:15 (GMT+7) |
| Số | 1.234.567,89 | 1,234,567.89 | 1,234,567.89 |
| Tiền VND | 1.234.567 ₫ | 1,234,567 ₫ | ₫1,234,567 |
| Tiền JPY | 1.234.567 ¥ | ¥1,234,567 | ¥1,234,567 |
| Tiền USD | 1.234,56 US$ | $1,234.56 | $1,234.56 |
| Phần trăm | 12,5% | 12.5% | 12.5% |

Timezone hiển thị theo D-11; offset chỉ hiện khi khác timezone trình duyệt. Nhiều hệ thống nghiệp vụ tại Việt Nam dùng dấu phẩy phân cách hàng nghìn — dùng ghi đè theo tenant (UX-13) thay vì đổi mặc định của locale.

### 2.2.4 Phím tắt chuẩn

| Phím | Phạm vi | Hành động | Pri |
|---|---|---|---|
| `/` | Trang list, focus ngoài ô nhập | Focus ô search của grid | P0 |
| Ctrl/Cmd+S | Form đang focus | Lưu (chặn hành vi lưu trang của trình duyệt chỉ trong phạm vi này) | P0 |
| Ctrl/Cmd+Enter | Form, dialog | Submit primary action | P0 |
| Escape | Overlay | Đóng, qua dirty guard | P0 |
| Ctrl/Cmd+K | Toàn cục | Command palette | P1 |
| `?` | Toàn cục, focus ngoài ô nhập | Mở bảng phím tắt | P1 |

Phím chuyển workspace tab: chưa chốt, phải không trùng phím trình duyệt (P1).

### 2.2.5 Checklist chống dư thừa (UX-17)

Mỗi màn hình phải qua checklist này trước khi coi là xong. Một mục "Có" là một lỗi cần sửa, không phải gợi ý. Bản v1.4 nới ba mục (R-02, R-03, R-07) cho nhận diện V2; bảng dưới là bản đang hiệu lực.

| # | Câu hỏi | Nếu "Có" thì |
|---|---|---|
| R-01 | Một thông tin có xuất hiện **từ hai chỗ trở lên** trên cùng màn hình không? | Giữ đúng một chỗ, nơi người dùng cần nó khi hành động. Ngoại lệ phải ghi ở `docs/decisions.md` |
| R-02 | Có khối nào **không hiện dữ liệu thật** (khối giữ chỗ, số liệu bịa, card chỉ chứa version/ETag) không? | Bỏ. Card metadata (ngày tạo, người sửa) được phép khi là dữ liệu thật của bản ghi (V2-05) |
| R-03 | Có card lồng trong card, hoặc khung bao một khối chỉ có một dòng không? | Bỏ khung trong; nội dung trang đặt trong đúng một lớp Card (V2-02) |
| R-04 | Có nhãn, tiêu đề hay mô tả nhắc lại điều đã hiển nhiên (mô tả lặp lại tiêu đề) không? | Bỏ |
| R-05 | Có trạng thái được báo bằng nhiều kênh cùng lúc (badge + banner + toast cho cùng một sự kiện) không? | Một kênh theo mức độ: lỗi chặn → banner; trạng thái bản ghi → badge; xác nhận ngắn → toast |
| R-06 | Có nút hay hành động mà người dùng hiện tại không dùng được hoặc hiếm khi dùng ở màn này không? | Ẩn nếu không có quyền (PC-10); chuyển hành động hiếm vào menu "Thêm" |
| R-07 | Có gradient, hình minh họa, ảnh nền, animation khi mở trang, hoặc icon khác nghĩa với chữ bên cạnh không? | Bỏ (V2-03, V2-04). Icon cùng nghĩa với chữ được dùng rộng rãi |
| R-08 | Có cột trong grid mà nghiệp vụ không dùng để đối chiếu, lọc hay ra quyết định không? | Ẩn mặc định (người dùng tự bật qua column visibility) |
| R-09 | Có text hướng dẫn mà control đã tự giải thích được không? | Bỏ; helper text chỉ cho định dạng, ràng buộc hay hệ quả không hiển nhiên |
| R-10 | Có vùng trống bị "lấp" bằng nội dung phụ không gắn với việc người dùng làm ở màn này không? | Để trống hoặc cho nội dung chính giãn ra (SH-06) |

Nguyên tắc chung khi phân vân: **bớt một thành phần** trước, thêm lại khi có người dùng thực tế cần. Thêm UI mới vào màn đã duyệt phải chỉ ra mục R nào nó không vi phạm.

### 2.3 Hybrid Workspace

**Route và tab identity**

| Route kind | URL chuẩn | Tab identity |
|---|---|---|
| List | `/users` | `users:list` |
| Create | `/users/new` | `users:create` |
| Duplicate | `/users/new?from=:id` | `users:duplicate:<id>` |
| Detail | `/users/:id` | `users:detail:<id>` |
| Edit | `/users/:id/edit` | `users:edit:<id>` |

Đoạn path `new` là từ khóa dành riêng; route `new` được match trước `:id` và resource ID không bao giờ được là `new`. Identity luôn được scope ngầm định theo `(userId, tenantId)`; phần "context" bổ sung chỉ dùng khi module khai báo (ví dụ `po:detail:<id>@rev:<n>`).

| ID | Requirement | Class | Pri |
|---|---|---|---|
| WS-01 | URL là nguồn sự thật của route active. Tab registry chỉ quản lý identity, thứ tự, pin; không tạo router thứ hai | M | P0 |
| WS-02 | Identity = route kind + canonical resource ID + context tùy chọn (bảng trên). Query filter **không** tạo tab mới | M | P0 |
| WS-03 | **Deep link vào identity đã tồn tại**: activate tab đó; query parameter hợp lệ của URL đến **thắng** state hiện có của tab (filter/sort/page được thay, selection bị xóa). Nếu tab đích đang dirty, URL đến không ghi đè draft; chỉ activate tab và hiển thị thông báo | M | P0 |
| WS-04 | Overview cố định nếu người dùng có quyền và **không** tính vào giới hạn. Tối đa 12 tab còn lại (đề xuất, cấu hình được). Khi đầy, yêu cầu người dùng chọn tab để đóng; không tự evict tab dirty | M | P0 |
| WS-05 | Đóng tab active → chuyển sang tab bên trái, nếu không có thì Overview hoặc route mặc định hợp lệ. Pin, reorder, close others, close right là P1. Mọi thao tác đóng đi qua dirty guard | M | P0 |
| WS-06 | Browser Back/Forward và deep link phải resolve đúng route và kiểm tra quyền. Back/Forward rời khỏi form dirty phải đi qua dirty guard | M | P0 |
| WS-07 | Tab có thể tắt theo cấu hình project; dirty guard vẫn hoạt động | M | P0 |
| WS-08 | Vòng đời tab: created → active ↔ inactive → (suspended → restoring) → closing → disposed. Dirty, pinned, permission, pending mutation là thuộc tính độc lập với vòng đời | M | P0 |
| WS-09 | Không dispose tab có mutation chưa xác định kết quả khi chưa có chính sách recovery | M | P0 |
| WS-10 | **Chính sách mount (MVP)**: tab dirty hoặc có pending mutation **luôn được giữ mounted**. Tab sạch có thể unmount khi số tab mounted vượt N (mặc định 6, cấu hình được) và được khôi phục từ URL + metadata. Suspend kèm snapshot draft chỉ được bật sau khi spike D-06 kiểm chứng. Không đánh đổi draft lấy mục tiêu RAM | M | P0 |
| WS-11 | Metadata workspace không chứa secret, filter nhạy cảm, raw response hay draft nhạy cảm; scope theo user/tenant/schema version. URL chỉ chứa query parameter trong allowlist và không nhạy cảm | M | P0 |
| WS-12 | Refresh hoặc đóng trình duyệt khi có draft: cảnh báo best-effort theo khả năng trình duyệt. Không cam kết khôi phục sau crash | M | P0 |
| WS-13 | Logout, đổi tenant hoặc bị thu hồi quyền → dọn cache, draft và tab không còn quyền. Không restore workspace trước khi xác thực xong | M | P0 |
| WS-14 | Chuyển tenant: guard dirty → khóa context cũ → cancel/bỏ qua response cũ → resolve quyền mới → restore metadata của tenant mới; backend xác nhận tenant. Nếu thất bại, giữ nguyên context cũ an toàn hoặc chặn workspace; không trộn dữ liệu | C: khi bật multi-tenant | P1 |
| WS-15 | **Đồng bộ đa cửa sổ**: logout, hết hạn session, đổi tenant và thay đổi quyền được phát qua BroadcastChannel (fallback `storage` event) tới mọi browser window cùng origin. Window nhận sự kiện phải purge hoặc khóa dữ liệu trong ≤2 giây và hiển thị trạng thái tương ứng | M | P0 |

**Quyền sở hữu state theo sự kiện**

| State | Chuyển tab | Refresh | Owner |
|---|---|---|---|
| Route active | Khôi phục | Từ URL | Router |
| Filter/sort/page | Giữ | URL an toàn hoặc metadata | Page query |
| Scroll | Giữ | Tùy chọn | Grid/page |
| Selection | Giữ theo instance | Reset | Grid |
| Draft | Giữ in-memory (WS-10) | Không cam kết | Form (RHF) trong tab mounted |
| Danh sách tab | Giữ | Metadata an toàn, revalidate quyền | Workspace manager |
| Column preferences | Giữ | Khôi phục có version | Preferences |
| Server data | Theo cache policy | Revalidate | Query cache |

---

## 3. Design System

### 3.0 Nhận diện thị giác V2 (v1.4, thay "sổ sách" V-01…V-07)

Mục tiêu: màn quản trị "đầy" và giàu thông tin theo tinh thần AdminLTE v4, nhưng tự vẽ bằng token của EAF, không dùng tên, logo, ảnh hay CSS của AdminLTE. Quy tắc bắt buộc:

| # | Quy tắc |
|---|---|
| V2-01 | Sidebar tối, vùng nội dung sáng (dark mode: cả hai tối, sidebar tối hơn). Một màu thương hiệu (xanh ngọc) cho hành động chính; màu solid khác chỉ dùng cho ô icon của ô số, biểu đồ, badge trạng thái (ô số tự nó là Card nền surface, v1.6). |
| V2-02 | Nội dung đặt trong Card (viền 1px + bóng tỏa nhẹ, bo 10px); control bo 6px; lớp nổi (dialog, drawer) bo 14px; không nút viên thuốc trừ badge đếm. |
| V2-03 | Icon được dùng rộng rãi ở menu, ô số, header card, timeline; mỗi icon phải cùng nghĩa với chữ bên cạnh, không icon đứng một mình thiếu accessible name. |
| V2-04 | Không gradient, không hình minh họa, không ảnh nền, không animation khi mở trang. |
| V2-05 | Dashboard và trang chi tiết được phép nhiều khối song song, nhưng mỗi khối phải hiện dữ liệu thật của mock; không khối giữ chỗ, không số liệu bịa. |
| V2-06 | Thông tin không lặp ở hai chỗ trên cùng màn trừ ngoại lệ đã ghi (R-01); không nút người dùng không có quyền (R-06). Checklist đầy đủ ở §2.2.5. |
| V2-07 | Giữ: phông chữ hệ thống, số trong bảng tabular-nums; trạng thái bản ghi có icon + chữ (DS-02); nhãn MOCK DATA màu vàng nâu. |
| V2-08 | Chuyển trạng thái êm: màu nền, viền, chữ, bóng của control đổi trong 150ms; lớp nổi hiện dần 140ms. Chỉ để đáp lại thao tác của người dùng, tắt khi `prefers-reduced-motion: reduce`; vẫn không animation khi mở trang (V2-04). |

### 3.1 Token

Phân lớp primitive → semantic → component override (chỉ khi cần). Theme ánh xạ semantic token; code nghiệp vụ không hardcode palette.

**Nguồn giá trị duy nhất là `docs/design-system/tokens.json`.** Spec chỉ quy định tên token, vai trò và ràng buộc; bảng dưới chép giá trị tại ngày 2026-12-21 để tiện đọc, khi lệch thì `tokens.json` thắng. Tỉ lệ contrast không ghi trong spec nữa: các cặp bắt buộc khai trong `tokens.json` (`contrast`) và được kiểm bằng `pnpm tokens:contrast` (DS-14). Custom brand phải qua cùng bộ kiểm (DS-03).

| Nhóm | Token | Light | Dark | Ràng buộc |
|---|---|---|---|---|
| Nền | canvas / surface / surface-muted | #F4F2EC / #FCFBF8 / #EAE7DE | #141412 / #1C1B18 / #282722 | Card dùng `surface` trên `canvas` |
| Chữ | text / text-secondary / placeholder | #1C1B18 / #55524A / #6F6B60 | #EEEBE3 / #B9B5A9 / #A19D90 | ≥4.5:1 trên cả `surface` và `surface-muted` |
| Viền | border / control-border | #D9D5C9 / #79756A | #383630 / #8A867A | `border` **chỉ** để phân tách; ranh giới control dùng `control-border` (≥3:1) |
| Thương hiệu | primary / primary-hover / on-primary | #0F5A63 / #0A454C / #FFFFFF | #1D7C88 / #176872 / #FFFFFF | Xanh ngọc (V2-01). Chỉ cho hành động chính và mục menu đang chọn |
| Thương hiệu | primary-text / focus | #0F5A63 / #0F5A63 | #6CC3CE / #7FD0DA | Link và chữ nhấn dùng `primary-text`, không dùng `primary` làm màu chữ ở dark |
| Thương hiệu | primary-hover-ring | transparent | rgba(255,255,255,0.24) | UX-16: viền sáng 1px khi hover ở dark |
| Trạng thái | success fg/bg | #166534 / #DCFCE7 | #86EFAC / #14532D | Luôn kèm icon hoặc chữ (DS-02) |
| Trạng thái | warning fg/bg | #A14A08 / #FEF3C7 | #FDE68A / #78350F | |
| Trạng thái | danger fg/bg | #B91C1C / #FEE2E2 | #FCA5A5 / #7F1D1D | |
| Trạng thái | info fg/bg | #0F5A63 / #D6EBEE | #A9DDE3 / #12383D | |
| Trạng thái | status-border-success / warning / danger / info | #16A34A / #D97706 / #DC2626 / #0F7A87 | #22C55E / #F59E0B / #EF4444 / #2AA3B2 | Viền Alert và field lỗi (UX-11) |
| Nút hủy diệt | danger-solid / hover | #B91C1C / #991B1B | #DC2626 / #B91C1C | Chữ trắng |
| Vô hiệu | disabled-bg / fg / border | #EAE7DE / #9A958A / #D9D5C9 | #282722 / #6F6B60 / #383630 | Miễn trừ contrast (WCAG 1.4.3); bắt buộc kèm `disabled`/`aria-disabled` |
| Grid | row-hover / row-selected / row-selected-indicator | #F0EDE5 / #E3EEEC / #0F5A63 | #22211D / #17302F / #6CC3CE | Hàng chọn **bắt buộc** kèm vạch trái 3px và checkbox (DS-13) |
| Overlay | scrim | rgba(15,23,42,0.48) | rgba(0,0,0,0.64) | |
| Mock | mock fg/bg | #5C4A12 / #E6DAB4 | #EBDDAE / #4A3C12 | Vàng nâu (V2-07), tách khỏi mọi màu status |
| Sidebar | sidebar / sidebar-hover / sidebar-active / sidebar-border | #1E2322 / #2B3230 / #0F5A63 / #2F3634 | #0E1110 / #1A1F1E / #1D7C88 / #22282A | Sidebar luôn tối (V2-01) |
| Sidebar | sidebar-fg / sidebar-fg-muted / sidebar-active-fg / focus-on-dark | #E6E9E8 / #A3ADAA / #FFFFFF / #7FD0DA | #DDE2E0 / #98A29F / #FFFFFF / #7FD0DA | Focus ring trên nền tối dùng `focus-on-dark` |
| Ô số | solid-primary / info / success / warning / danger / accent | #0F5A63 / #0B6E99 / #15803D / #F2A600 / #B91C1C / #6D28D9 | #1D7C88 / #0E7AA8 / #15803D / #D9950A / #C2271F / #7C3AED | Chỉ cho StatBox, kèm `on-solid-*` tương ứng; không dùng cho nút hay badge |

Nút secondary (outline): nền `surface`, viền `control-border`, chữ `text`; hover nền `surface-muted`.

**Focus ring** (bắt buộc, DS-12): outline 2px màu `focus`, offset 2px để lộ khe màu nền giữa ring và control. Không đặt ring sát control: `focus` trùng màu nút primary ở light, không có khe thì ring không thấy được. Trên nền tối (sidebar) dùng `focus-on-dark`.

**Status trên nền status nhạt**: nền status chênh rất ít so với surface, nên Alert phải có viền `status-border-*` hoặc vạch trái 4px, và **luôn có icon** (DS-02). Badge status có icon hoặc chữ đủ nghĩa, không chỉ dựa vào màu nền.

**Palette chart (categorical, theo thứ tự cố định)**

| Slot | Light | Dark |
|---|---|---|
| 1 | #257DE0 | #338CED |
| 2 | #F47230 | #E76624 |
| 3 | #00B894 | #00A888 |
| 4 | #F2A600 | #D28E05 |
| 5 | #EE7FAC | #E24D8B |
| 6 | #008A17 | #0AAC23 |

Palette chart được validator kiểm (lightness band, chroma, tách biệt màu cho người mù màu, contrast) trên nền của bản v1.2; **chưa chạy lại trên nền `surface` v2**, việc này gắn vào D-07. Ở light, slot 2, 3, 4, 5 dưới 3:1 so với nền, nên chart light **bắt buộc** có nhãn trực tiếp hoặc bảng dữ liệu thay thế (DS-10). Scatter/bubble/small multiples tối đa 3 series; series thứ 7 trở đi gộp vào "Khác", không sinh màu mới. Màu status không bao giờ dùng làm màu series.

Kiểm contrast tự động chỉ tính trên cặp màu tĩnh bằng công thức WCAG 2.x; vẫn phải kiểm tra trên UI thật (hover, disabled, selected, overlay, chữ VI/JA dài) trước khi phê duyệt D-07. Trang design system tham chiếu: xem Phụ lục D.

**Typography**

| Thang | Size/line-height (px) | Ghi chú |
|---|---|---|
| Display | 36/44 | |
| Page title | 28/36 | |
| Section | 20/28 | |
| Component | 16/24 | |
| Body | 14/20 (locale `ja`: 14/22) | |
| Label | 13/18 (locale `ja`: 13/20) | |
| Metadata | 12/16 (locale `ja`: 12/18) | Không dùng 12px cho nội dung JA cần đọc kỹ |

Font: phông chữ hệ thống cho mọi locale (V2-07), gồm fallback CJK của hệ điều hành (Hiragino Sans, Yu Gothic, Meiryo); phông monospace hệ thống cho dữ liệu kỹ thuật. Không tải web font. Weight 400/500/600. Số dùng tabular figures, căn phải.

**Thang khác**: spacing 4/8/12/16/20/24/32/40/48/64; radius 6 (control), 10 (card/grid), 14 (overlay), full (avatar, badge đếm) theo V2-02; elevation 0 (surface), 1 (dropdown), 2 (modal); motion 100–220ms và tôn trọng `prefers-reduced-motion`; icon Lucide 12/16/20/24/32/48, icon-only phải có accessible name; chiều cao control 28/32/36/44; pointer target ≥24 CSS px hoặc ngoại lệ hợp lệ theo WCAG 2.5.8.

| ID | Requirement | Class | Pri |
|---|---|---|---|
| DS-01 | Code nghiệp vụ chỉ dùng semantic token; không hardcode màu | M | P0 |
| DS-02 | Không truyền đạt trạng thái chỉ bằng màu sắc (kèm icon/text) | M | P0 |
| DS-03 | Brand tùy chỉnh phải đạt contrast DS/A11Y-01 trên mọi trạng thái; build/config từ chối palette không đạt | M | P1 |
| DS-12 | Focus ring 2px + offset 2px theo §3.1, áp dụng cho mọi control qua `:focus-visible`; không component nào tự tắt outline | M | P0 |
| DS-13 | Selected row và Alert/badge status không chỉ dựa vào màu nền (vạch chỉ báo, checkbox, icon, viền theo §3.1) | M | P0 |
| DS-14 | Mỗi thay đổi palette phải chạy lại script kiểm tra contrast (và validator chart với palette chart) và đính kèm kết quả vào PR | M | P0 |

### 3.2 Component contract

Mỗi component được tài liệu hóa theo: mục đích, anatomy, typed props/events, variants, các trạng thái áp dụng, bàn phím, accessibility, responsive, theme, localization, ràng buộc, test. Chỉ ghi phần khác với baseline chung.

| ID | Requirement | Class | Pri |
|---|---|---|---|
| DS-04 | Owned component dựa trên native HTML/Radix/shadcn; không fork library khi không cần | M | P0 |
| DS-05 | UI primitive không gọi API, không đọc permission nghiệp vụ | M | P0 |
| DS-06 | Ưu tiên composition, không tạo mega component. Controlled/uncontrolled chỉ hỗ trợ khi có use case; không đổi mode trong vòng đời | M | P0 |
| DS-07 | Button: default/hover/pressed/focus/disabled/loading; loading giữ nguyên kích thước và chặn submit trùng | M | P0 |
| DS-08 | Input luôn có label; helper/error liên kết qua ARIA; read-only cho đọc/sao chép, disabled cho không khả dụng | M | P0 |
| DS-09 | Status chỉ dùng 5 sắc thái neutral/success/warning/danger/info, ánh xạ từ business status; không tự tạo màu | M | P0 |
| DS-10 | Chart dùng palette categorical §3.1 theo thứ tự cố định (màu theo thực thể, không theo thứ hạng; ngoại lệ v1.5: donut có hơn 6 lát thì sắp giảm dần, giữ 5 lát lớn nhất và gộp "Khác", khi đó màu theo vị trí); có đơn vị, legend khi ≥2 series, tooltip khi hover, bảng/text thay thế, nhãn trực tiếp ở light mode; một trục Y (không dual-axis); không 3D | M | P1 |
| DS-11 | Chỉ build component được dùng trong vertical slice; catalog trên Storybook (đề xuất) | S | P0 |

| Nhóm | Catalog P0 | Ứng viên P1/P2 |
|---|---|---|
| Actions | Button, IconButton, DropdownMenu | SplitButton, ButtonGroup |
| Input | Input, Textarea, CodeInput, NumberInput, CurrencyInput, PasswordInput, Select, Combobox, Checkbox, Radio, Switch, DatePicker | MultiSelect, DateRange, DateTime, Time, Upload, RichText |
| Display | Table, DataGrid, Card, Badge, Avatar, Statistic, DescriptionList | Timeline, chart nâng cao |
| Navigation | Sidebar, Breadcrumb, Tabs, WorkspaceTabs, Pagination | CommandPalette, SavedViews |
| Overlay | Dialog, AlertDialog, Drawer, Popover, Tooltip | ContextMenu |
| Feedback | Alert, Toast, Skeleton, Spinner, EmptyState, ErrorState, OutcomeBanner (UX-05), MockBadge (UX-15) | Job progress |
| Layout | AppShell, PageHeader, PageContent, Footer, Section, Stack, Grid, Divider | Template chuyên biệt |

---

## 4. Adaptive Data Grid

### 4.1 Profile

| Profile | Capability | Pri |
|---|---|---|
| Standard | Search, filter, sort, pagination, row selection, bulk action, column visibility, sticky header, density | P0 |
| Advanced | + resize/reorder/pin, multi-sort, filter builder, saved views, grouping, aggregation, expandable row, virtualization, inline edit tùy chọn | P1 |
| Spreadsheet | + cell/range selection, clipboard, batch draft, undo/redo | P2 |

Một grid core; profile chỉ là bộ mặc định. Capability chỉ bật khi adapter hỗ trợ. Không cam kết mọi capability của TanStack Table đều có sẵn.

### 4.2 Hợp đồng query/data

| Trường | Hợp đồng |
|---|---|
| gridId | Định danh ổn định |
| rowId | Định danh ổn định từ backend; không dùng index |
| search | Chuỗi, áp dụng trên các field trong allowlist |
| filters | field/operator/value có kiểu; AND/OR nếu adapter hỗ trợ |
| sorting | Danh sách field/direction có thứ tự; backend đảm bảo tie-breaker ổn định |
| pagination | Offset (page/pageSize) **hoặc** cursor; không trộn |
| grouping/aggregation | Tùy chọn, theo thao tác được hỗ trợ |
| response | Rows, page info, totalCount tùy chọn, aggregates, version metadata |

| ID | Requirement | Class | Pri |
|---|---|---|---|
| DG-01 | Server-side là mặc định cho dữ liệu lớn; client-side chỉ khi đã tải toàn bộ dataset hợp lệ. Không sort/filter riêng trang hiện tại rồi trình bày như toàn bộ dataset | M | P0 |
| DG-02 | Cursor pagination không giả lập total count hay nhảy trang tùy ý | M | P0 |
| DG-03 | Thay đổi query reset về trang đầu; dùng request cancellation hoặc generation check để chặn stale response | M | P0 |
| DG-04 | Quick search debounce 300ms (đề xuất) và **không kích hoạt khi IME đang composition** (chờ `compositionend`). Query ERP nặng dùng nút Search/Apply tường minh | M | P0 |
| DG-05 | Page size mặc định 25; lựa chọn 25/50/100 ở P0; 200 chỉ khi bật virtualization (P1) | M | P0 |
| DG-06 | Sau khi xóa làm trang hiện tại mất hiệu lực → điều chỉnh trang và refetch | M | P0 |

### 4.3 Hợp đồng cột và hiển thị

Mỗi cột khai báo: ID ổn định, label key, accessor, type, formatter, width/min/max, alignment, các cờ sortable/filterable/resizable/pinnable/hideable/editable/exportable, aggregation, permission.

| ID | Requirement | Class | Pri |
|---|---|---|---|
| DG-07 | Cột required không ẩn được. Số cột pin trái/phải được giới hạn để còn vùng scroll | M | P0 (pin P1) |
| DG-08 | Preferences có version; bỏ qua column ID không còn tồn tại; có reset về mặc định | M | P0 |
| DG-09 | Ẩn cột **không** phải biện pháp bảo mật; backend không trả field trái quyền | M | P0 |
| DG-10 | Toàn vẹn hiển thị: text trái, số phải; null hiển thị "—" nhưng giá trị raw giữ null; identifier dạng chuỗi giữ số 0 đầu; decimal dạng chuỗi hoặc exact-decimal contract; sort trên giá trị raw; date-only không đổi timezone | M | P0 |

Kích thước: header 40px; row compact 32 / standard 44 / comfortable 56; padding ngang 12px; border ngang bật, border dọc và zebra tắt (tùy preference); hover/selected/focus phân biệt được.

### 4.4 Filter, selection, bulk action

Toán tử filter: text equals/contains/starts/ends; numeric equals/gt/lt/between; date on/before/after/between; enum in/not-in; boolean; nullable is-null/is-not-null. Chuỗi rỗng khác null. Chuẩn hóa full-width/half-width chỉ khi field contract quy định. Độ sâu AND/OR do adapter giới hạn.

| ID | Requirement | Class | Pri |
|---|---|---|---|
| DG-11 | Selection tường minh theo rowId. Header checkbox chọn các row eligible **của trang hiện tại**, indeterminate khi chọn một phần | M | P0 |
| DG-12 | **Selection qua trang**: selection được giữ khi chuyển trang trong cùng một query; hiển thị tổng số đã chọn và có lệnh "Bỏ chọn tất cả". Khi query thay đổi (search/filter/sort) → selection bị xóa, hoặc yêu cầu xác nhận lại; không âm thầm mở rộng phạm vi | M | P0 |
| DG-13 | "Chọn tất cả kết quả khớp" là hành động riêng, cần backend hỗ trợ query snapshot/token hoặc explicit scope; hiển thị số lượng nếu biết | C: khi backend hỗ trợ | P1 |
| DG-14 | Bulk action xác nhận phạm vi, quyền, eligibility; backend kiểm tra lại; với chính sách partial, báo thành công/thất bại theo từng bản ghi | M | P0 |
| DG-15 | Selection không lẫn giữa tab, window hay tenant | M | P0 |
| DG-16 | Aggregation phân biệt page/filtered/group/grand/selected; khi phân trang server thì backend tính trên toàn query; không cộng các loại tiền tệ khác nhau khi chưa có quy tắc | M | P1 |
| DG-17 | Export: phạm vi rõ ràng, kiểm tra quyền, chống CSV formula injection theo policy. Encoding mặc định **UTF-8 có BOM** (Excel tiếng Nhật đọc đúng); CP932 là tùy chọn khi project yêu cầu. Export lớn chạy bằng backend job | M | P1 |
| DG-18 | Import: preview, validation, phân loại warning/error, chính sách all-or-nothing hoặc skip do nghiệp vụ quyết định, xác nhận, báo cáo kết quả; hỗ trợ CP932 khi được yêu cầu | M | P1 |

### 4.5 Editing (conditional)

| ID | Requirement | Class | Pri |
|---|---|---|---|
| DG-19 | Luồng: original/version → draft → client validation → commit tường minh → server validation → reconcile. Mode: cell/row/batch/drawer/full page. Không auto-save từng cell mặc định | C: khi bật inline edit | P1 |
| DG-20 | Dirty theo rowId/columnId; cell invalid giữ input và không commit; tổng dẫn xuất đánh dấu là preview; sort khi có draft dùng nhất quán committed hoặc draft value theo policy | C | P1 |
| DG-21 | Conflict hiển thị original/draft/latest; không mặc định last-write-wins. Partial success giữ draft thất bại; atomicity do backend quyết định. Undo/redo chỉ áp dụng cho draft chưa commit | C | P1 |
| DG-22 | Bàn phím: mũi tên, Enter/F2 sửa, Escape hủy, Shift+mũi tên chọn vùng, Ctrl/Cmd+C/V, Ctrl/Cmd+Z; không chặn IME; profile Standard dùng native table semantics | C | P1/P2 |
| DG-23 | Clipboard kiểm tra kích thước/kiểu/quyền; không ghi vào cell read-only; preview lỗi trước khi commit | C | P2 |
| DG-24 | Virtualization chỉ render viewport + overscan; phải kiểm chứng focus, ARIA, scroll, pinned column; không thay thế server pagination | C: khi bật virtualization | P1 |

---

## 5. Hybrid Form System

Composition-first với React Hook Form + Zod (đề xuất). Schema renderer P1 giới hạn ở metadata khai báo cho CRUD; runtime custom field và version migration là P2. Không chạy script tùy ý. Standard/Advanced/Dynamic dùng chung một core.

### 5.1 Layout và mode

| ID | Requirement | Class | Pri |
|---|---|---|---|
| FM-01 | Layout: một cột (login/settings), hai cột (master), section (form dài), wizard (bước phụ thuộc nhau), master-detail (chứng từ), drawer (quick edit), full page (phức tạp) | S | P0 |
| FM-02 | Action footer sticky khi form dài và không che field đang focus | M | P0 |
| FM-03 | Mode Create/Edit/View/Duplicate ở P0; Review/Approve/Draft là conditional. Duplicate loại bỏ primary key, version, audit, approval status; chỉ sao chép field được phép (route: WS bảng 2.3) | M | P0 |
| FM-04 | View mode hiển thị text thay vì hàng loạt control disabled khi phù hợp | S | P0 |

### 5.2 Hợp đồng field

Mỗi field khai báo: ID/path ổn định, label key, type, default, required, validators, helper, visibility, readonly, disabled, permission, dependencies, parser/formatter/serializer.

| ID | Requirement | Class | Pri |
|---|---|---|---|
| FM-05 | Text/code giữ nguyên Unicode và số 0 đầu. Number: integer/decimal, âm, min/max theo nghiệp vụ. Money: currency + precision. Percent: xác định thang 0–1 hay 0–100. Date-only: ISO date. Datetime: theo timezone contract (PC-24). Time-only không tự gắn ngày | M | P0 |
| FM-06 | Không trim/uppercase/normalize toàn cục; chỉ theo field contract | M | P0 |
| FM-07 | IME tiếng Nhật phải hoàn tất composition trước khi search/validation làm thay đổi input | M | P0 |

### 5.3 Validation và dependency

| ID | Requirement | Class | Pri |
|---|---|---|---|
| FM-08 | Thứ tự: parse input → field → cross-field → async → server business → transaction | M | P0 |
| FM-09 | Mặc định validate khi blur và submit; khi change chỉ dùng cho kiểm tra nhẹ hoặc revalidate lỗi đã hiện. Không hiển thị lỗi required ngay khi mở form create | M | P0 |
| FM-10 | Async validation debounce 300–500ms, hủy/bỏ qua kết quả cũ; server vẫn kiểm tra uniqueness | M | P0 |
| FM-11 | Error summary + focus vào field lỗi đầu tiên; ánh xạ lỗi theo field path; lỗi không ánh xạ được hiển thị ở mức form | M | P0 |
| FM-12 | Parent thay đổi → revalidate child; giữ giá trị nếu còn hợp lệ, ngược lại reset/cảnh báo theo policy | M | P0 |
| FM-13 | Khi edit, giá trị tham chiếu không còn trong options: hiển thị giá trị đã lưu kèm cảnh báo (nếu còn quyền đọc); không để trống, không tự thay thế | M | P0 |
| FM-14 | Chính sách hidden field tách bạch: giữ/xóa giá trị khi ẩn, và khi submit thì omit/null/value — do nghiệp vụ quyết định. Không gửi field trái quyền | M | P0 |

### 5.4 Vòng đời form

```text
Initializing → Ready → Dirty → Validating → Submitting → Saved/Reconciled
                         ↑          │              │
                         └── Invalid┘              ├→ Submit failed  (giữ draft)
                                                   ├→ Conflict       (original/draft/latest)
                                                   └→ Unknown outcome (UX-05)
```

| ID | Requirement | Class | Pri |
|---|---|---|---|
| FM-15 | Validation failure và submit failure giữ nguyên draft | M | P0 |
| FM-16 | Unknown outcome là trạng thái riêng, khác failure; hiển thị theo UX-05 | M | P0 |
| FM-17 | Dirty là so sánh dẫn xuất với baseline, không chỉ dựa vào touched. Save thành công cập nhật baseline từ canonical response của server | M | P0 |
| FM-18 | Khi đang submit thì khóa gửi trùng; không tự retry mutation chưa rõ kết quả | M | P0 |
| FM-19 | Đóng form dirty: Tiếp tục / Bỏ thay đổi / Lưu và đóng (nếu hỗ trợ); chỉ đóng sau khi lưu được xác nhận thành công | M | P0 |
| FM-20 | Session hết hạn khi đang sửa: giữ draft in-memory, reauth theo PC-05, khôi phục đúng identity/context/quyền. Logout purge draft. Mặc định không lưu draft vào browser storage | M | P0 |

### 5.5 Master-detail, wizard, upload

| ID | Requirement | Class | Pri |
|---|---|---|---|
| FM-21 | Row mới có temporary ID ổn định; row cũ dùng persisted ID; theo dõi inserted/updated/deleted; validate theo row và liên row; tổng chính xác theo quy tắc làm tròn nghiệp vụ (D-09) | M | P1 |
| FM-22 | Backend chịu trách nhiệm atomic transaction khi nghiệp vụ yêu cầu; frontend không giả định tự đảm bảo atomicity | M | P1 |
| FM-23 | Wizard giữ giá trị giữa các bước, validate trước khi Next, revalidate toàn form trước submit; Back không mất dữ liệu | M | P1 |
| FM-24 | Upload: kiểm tra size/type, progress thực, retry/cancel theo API, dọn file mồ côi theo policy backend | C: khi có upload | P1 |

### 5.6 Hợp đồng mapping

API DTO → Form View Model → Request DTO. Không gửi raw response ngược lại backend; allowlist field; phân biệt omitted/null/empty; dùng version/ETag; xác định full hay partial update. Chỉ tách model khi ngữ nghĩa khác nhau. Backend là nguồn tin cậy; preview phía client không thay thế tính toán server. (FM-25, Class M, P0)

---

## 6. Modular Platform Core

### 6.1 Bootstrap

```text
Load + validate runtime config
  → init theme / i18n / API client        (song song khi độc lập)
  → resolve session → user / tenant → permissions
  → registry availability → restore workspace an toàn → Ready
```

| ID | Requirement | Class | Pri |
|---|---|---|---|
| PC-01 | Cần auth → chuyển login. Config bắt buộc không hợp lệ → màn lỗi an toàn. Permission không resolve được → deny. Thành phần tùy chọn lỗi → chế độ degraded | M | P0 |
| PC-02 | Không tải dữ liệu protected trước khi resolve xong context | M | P0 |

### 6.2 Xác thực và phân quyền

| ID | Requirement | Class | Pri |
|---|---|---|---|
| PC-03 | Auth adapter contract: initialize, signIn, signOut, sessionStatus, reauthenticate, refresh (tùy chọn). Cookie session / OIDC-SSO / token mode do project chọn (D-02). Không tự xây IdP | M | P0 |
| PC-04 | OIDC dùng library chuẩn và redirect allowlist; cookie mode có CSRF policy; không có secret trong browser bundle | M | P0 |
| PC-05 | **Reauthentication bảo toàn draft**: khi có draft dirty, reauth **không được** làm rời khỏi document hiện tại (dùng popup, silent renew hoặc dialog nhập credential). Nếu IdP chỉ hỗ trợ redirect, project phải chọn trong D-02: (a) cảnh báo người dùng sẽ mất draft, hoặc (b) lưu draft tạm trong `sessionStorage` có mã hóa, TTL ≤15 phút, xóa ngay sau restore hoặc logout | M | P0 |
| PC-06 | Trạng thái session: unauthenticated / authenticating / authenticated / reauthenticating / expired / terminated | M | P0 |
| PC-07 | Nhiều 401 đồng thời → refresh single-flight (nếu hỗ trợ), retry có giới hạn, không replay mutation không an toàn. 403 không tự logout. Logout invalidate session phía backend và purge state client (kèm WS-15) | M | P0 |
| PC-08 | Login: branding, chỉ hiện phương thức đã cấu hình, thông báo lỗi chung chung và an toàn; password reset/MFA là conditional | M | P0 |
| PC-09 | RBAC-first, mở rộng được sang policy: permission dạng `resource.action` (ví dụ `users.read`, `users.update`, `purchase-orders.approve`). Phạm vi: module/route/action/record/field/data scope. Mặc định deny | M | P0 |
| PC-10 | Không có permission → ẩn. Có permission nhưng điều kiện nghiệp vụ chưa đạt → disable kèm lý do. Chỉ có quyền đọc → hiển thị read-only. Truy cập route không có quyền → trang Forbidden; không tiết lộ việc tài nguyên có tồn tại hay không khi chính sách yêu cầu | M | P0 |
| PC-11 | Backend enforce mọi request, kể cả export và deep link từ notification. Không tải field nhạy cảm rồi ẩn bằng CSS | M | P0 |
| PC-12 | **Phát hiện thay đổi quyền**: client revalidate permission khi (a) nhận 403 trên một thao tác trước đó được phép, (b) window quay lại focus/visible sau ≥5 phút, (c) định kỳ (mặc định 15 phút, cấu hình được), (d) nhận sự kiện server push nếu adapter hỗ trợ. Khi quyền đổi: invalidate cache/tab bị ảnh hưởng, chặn write dựa trên quyền cũ, phát sự kiện WS-15 | M | P0 |
| PC-13 | Tenant là ranh giới cô lập; organization là đơn vị nghiệp vụ; workspace không phải ranh giới bảo mật. Multi-tenant là P1 nhưng cô lập là bắt buộc khi bật | C: khi multi-tenant | P1 |

### 6.3 Registry và cấu hình

| ID | Requirement | Class | Pri |
|---|---|---|---|
| PC-14 | Manifest module: ID ổn định, version, label key, routes, navigation, permission yêu cầu, dependencies, feature yêu cầu, quick action, workspace policy | M | P0 |
| PC-15 | Validate ID/route trùng, dependency thiếu, vòng phụ thuộc; lỗi thì fail an toàn | M | P0 |
| PC-16 | Chỉ dùng code đăng ký tĩnh/lazy import; metadata từ xa chỉ được chọn capability đã biết, không thực thi code | M | P0 |
| PC-17 | Module bị tắt được xử lý nhất quán ở route/menu/action/tab. Availability = module enabled ∧ feature enabled ∧ permission granted; eligibility tách riêng. Feature flag không thay thế authorization | M | P0 |
| PC-18 | Lớp cấu hình: application defaults → deployment → tenant → user; policy bắt buộc thắng preference người dùng; mỗi key có schema, override được phép và fallback | M | P0 |
| PC-19 | Preferences (theme, language, density, sidebar, grid) có scope user/tenant/device/grid, có version, lưu an toàn | M | P0 |
| PC-20 | White-label: logo, favicon, tên, accent, locale mặc định; bắt buộc kiểm tra contrast (DS-03) | M | P1 |
| PC-21 | i18next với namespace theo module, fallback EN (đề xuất), chẩn đoán key thiếu | M | P0 |

### 6.4 API và cache

```text
Typed service → TanStack Query → API client → adapter → backend
```

| ID | Requirement | Class | Pri |
|---|---|---|---|
| PC-22 | API client xử lý: base URL, auth context, timeout, cancellation, correlation ID, parsing, chuẩn hóa lỗi, retry, file transfer | M | P0 |
| PC-23 | Error model: category, code, safe message, field errors, correlation ID, retryability, outcome (`failed` / `unknown`). Ánh xạ HTTP: 400/422 validation, 401 auth, 403 forbidden, 404 not found, 409/412 conflict, 429 backoff, 5xx transient/fatal theo contract | M | P0 |
| PC-24 | **Timezone và locale**: locale chỉ đổi định dạng hiển thị, không đổi currency hay timezone nghiệp vụ. Datetime hiển thị theo timezone được chốt trong D-11 (mặc định đề xuất: timezone của tenant, kèm ký hiệu offset khi khác timezone trình duyệt). Date-only không bao giờ chuyển đổi timezone | M | P0 |
| PC-25 | GET retry có giới hạn khi an toàn; POST/PATCH/PUT/DELETE không retry mặc định trừ khi đã chứng minh idempotency (idempotency key do adapter khai báo) | M | P0 |
| PC-26 | Unknown outcome cần status lookup/idempotency từ backend hoặc đối soát thủ công; không báo thành công/thất bại giả (UX-05) | M | P0 |
| PC-27 | Cache key gồm resource/query/context ảnh hưởng kết quả; cô lập theo user/tenant; cancel và generation check khi đổi context | M | P0 |
| PC-28 | Mutation thành công → invalidate/cập nhật dữ liệu liên quan. Refetch nền thất bại → giữ dữ liệu còn quyền và đánh dấu stale | M | P0 |
| PC-29 | Không nhân bản server data vào Zustand; không persist raw cache mặc định | M | P0 |

### 6.5 Tích hợp tùy chọn

| ID | Requirement | Class | Pri |
|---|---|---|---|
| PC-30 | Notification qua polling/SSE/WebSocket theo adapter; read/unread, action required, warning, job result; link phải kiểm tra lại quyền | C | P1 |
| PC-31 | Audit viewer: backend là nguồn tin cậy với event ID/time/actor/tenant/action/resource/result/correlation/change summary; không log giá trị nhạy cảm; tách audit khỏi analytics. Lọc được theo hành động, kết quả, loại đối tượng và khoảng ngày từ–đến (tính cả hai đầu, theo múi giờ nghiệp vụ; v1.6); dòng nhật ký dẫn tới bản ghi liên quan theo quyền; xuất theo DG-17 với quyền `audit.export` (v1.5) | C | P1 |
| PC-32 | Telemetry: P0 ghi nhận runtime tối thiểu + correlation ID; adapter monitoring bên ngoài ở P1; không xây monitoring platform | M | P0/P1 |
| PC-33 | Job: queued/running/completed/warnings/failed/cancelling/cancelled/unknown; backend thực thi; chỉ hiện progress khi có dữ liệu thật; cancel là yêu cầu chứ không phải xác nhận; tra cứu trạng thái sau khi kết nối lại | C | P2 |

### 6.6 Reference app P1 đã dựng (v1.5)

Các yêu cầu dưới đây ghi lại hành vi đã dựng ở §1.3.1 để có thứ kiểm chứng. Quy tắc nghiệp vụ trong RA-06, RA-07 là giả định trên mock, chờ D-09.

| ID | Requirement | Class | Pri |
|---|---|---|---|
| RA-01 | Tìm kiếm toàn cục chỉ trả về loại bản ghi mà người dùng có quyền đọc; backend lọc, client không tự lọc kết quả trái quyền. Kết quả nhóm theo loại, mỗi dòng dẫn tới trang chi tiết. Từ khóa rỗng không gửi request | M | P1 |
| RA-02 | Bảng lệnh (Ctrl/Cmd+K) chỉ liệt kê trang trong menu đã lọc quyền, mục yêu thích và gần đây; đóng bằng Escape và trả focus | M | P1 |
| RA-03 | Thông báo: số chưa đọc ở chuông, đánh dấu đã đọc từng cái và tất cả, đồng bộ giữa các window (WS-15). Mở thông báo dẫn tới bản ghi liên quan và kiểm tra lại quyền ở đích (PC-30) | M | P1 |
| RA-04 | Yêu thích và gần đây chỉ lưu loại + ID bản ghi, scope theo user (WS-11); tên hiển thị lấy lại từ server; bản ghi không còn quyền đọc hoặc đã xóa thì bị bỏ khỏi danh sách | M | P1 |
| RA-05 | Báo cáo: chọn kỳ (tháng/quý/năm), mỗi biểu đồ có bảng số liệu thay thế (DS-10), xuất CSV theo DG-17. Số liệu do backend tính; không lộ số đếm của tài nguyên người dùng không có quyền đọc | M | P1 |
| RA-06 | Vai trò: vai trò hệ thống chỉ xem. Người dùng chỉ cấp được quyền mình đang có và chỉ gán được vai trò có tập quyền nằm trong quyền của mình (`users.assign-role`). Không khóa, hạ quyền hay xóa quản trị viên cuối cùng; không tự khóa chính mình | M | P1 |
| RA-07 | Đơn mua hàng: vòng đời Nháp → Chờ duyệt → Đã duyệt / Bị từ chối, Hủy; người tạo không tự duyệt; hạn mức duyệt theo vai trò; thuế theo dòng, làm tròn half-up từng dòng trên số nguyên (không dùng float); chuyển trạng thái lệch trả 409. Quy tắc chi tiết PO-R01…R12 ở `docs/superpowers/plans/2026-12-20-eaf-v2-step-38.md` | C: chờ D-09 | P1 |
| RA-08 | Bản ghi có version; ghi kèm `If-Match`; lệch version trả 412 và UI hiện khối xung đột, giữ draft (AC-21). Áp dụng cho Users, Products, Roles, Đơn mua hàng | M | P1 |

---

## 7. Kiến trúc Frontend

### 7.1 Cấu trúc

Modular monolith, một React app, tổ chức feature-first/vertical slice. Không microfrontend, không tách package trước khi chứng minh được nhu cầu tái sử dụng.

```text
src/
  app/                 composition root, bootstrap, router
  foundation/
    design-system/     tokens, theme
    ui/                owned primitives
    enterprise/        grid, forms, composite UI
    templates/         page patterns
    shell/             navigation, workspace
    platform/          auth, permission, session, registry, API, i18n, prefs, cross-window sync
  adapters/            tích hợp bên ngoài
  modules/             business vertical slices
  shared/              contract/tiện ích không phụ thuộc domain
  assets/
tests/                 cross-module / E2E
docs/                  spec đã duyệt, ADR khi cần
```

### 7.2 Quy tắc phụ thuộc

| ID | Requirement | Class | Pri |
|---|---|---|---|
| AR-01 | `app` nối module/foundation/adapter. Module chỉ import public contract của foundation. Adapter hiện thực contract của core. Foundation không import module nghiệp vụ hay adapter cụ thể. UI primitive độc lập với platform. Domain logic độc lập với React | M | P0 |
| AR-02 | Không vòng phụ thuộc, không deep import xuyên ranh giới module; kiểm tra tự động (MAINT-01) | M | P0 |
| AR-03 | Shell nhận route đã đăng ký qua composition root, không import trực tiếp module nghiệp vụ | M | P0 |
| AR-04 | `shared` không phải nơi chứa tạm; public export tối thiểu; phụ thuộc giữa module phải tường minh | M | P0 |
| AR-05 | Cấu trúc module chỉ mở rộng khi cần (manifest, routes, features, domain/api/mappers/locales/tests). CRUD có thể dùng typed service, không cần thêm lớp repository/use-case thừa | S | P0 |

### 7.3 Quyền sở hữu state

| State | Owner |
|---|---|
| URL active | Router |
| Server state | TanStack Query |
| Danh tính | Session provider |
| Permission | Authorization context |
| Danh sách tab | Workspace manager |
| Filter an toàn | URL của page |
| Selection | Grid instance |
| Giá trị form | React Hook Form (trong tab mounted — WS-10) |
| Overlay | Local state |
| Theme, density | Preferences |

Không có hai nguồn sự thật cho cùng một state. Snapshot draft (khi bật suspend sau D-06) lưu values/baseline/errors khi cần, không serialize secret. UI được restore khôi phục focus/scroll khi khả thi.

### 7.4 Công nghệ ứng viên

React, TypeScript, Tailwind đã thống nhất. Ứng viên: Vite, React Router, TanStack Query/Table/Virtual, Zustand (chỉ global client state), React Hook Form, Zod, Radix/shadcn, Lucide, Recharts (lazy load), i18next, date-fns, React DayPicker, cmdk, Storybook, Vitest, RTL, MSW, Playwright, axe, ESLint/Prettier. Phiên bản, license và độ tương thích **chưa được kiểm chứng**; khóa version sau spike (D-04).

| ID | Requirement | Class | Pri |
|---|---|---|---|
| AR-06 | TypeScript strict; tránh `any` và type assertion không an toàn; validate runtime tại ranh giới tin cậy bên ngoài; grid/form/API có kiểu | M | P0 |
| AR-07 | Lazy load theo route; không memoization sớm; đo trước khi tối ưu | S | P0 |
| AR-08 | Error boundary ở mức app/page/widget khi hữu ích; lỗi async/event xử lý riêng. Không hiển thị stack, SQL hay token cho người dùng | M | P0 |

---

## 8. Yêu cầu phi chức năng và kiểm chứng

### 8.1 Nguyên tắc quyết định theo rủi ro

Đánh giá: tác động nghiệp vụ/dữ liệu, khả năng xảy ra, mức phơi nhiễm, khả năng phát hiện, khả năng phục hồi, biện pháp giảm thiểu, nghĩa vụ hợp đồng, rủi ro thay đổi, chi phí cơ hội. Mức severity không tự nó quyết định. Kết luận: sửa ngay / sửa trước release / giảm thiểu / lên lịch / chấp nhận / bác bỏ finding không có căn cứ / N/A.

Requirement M thất bại chặn release bị ảnh hưởng. S không đạt cần đánh giá rủi ro. C trở thành M khi được kích hoạt. Không điểm số tổng hợp nào được bù cho một M thất bại.

### 8.2 Bảng NFR

| ID | Requirement | Class | Kiểm chứng | AC |
|---|---|---|---|---|
| DI-01 | Toàn vẹn identifier/decimal/null/date | M | Contract fixture, round-trip | AC-06 |
| DI-02 | Đúng bản ghi, đúng query, đúng phạm vi bulk | M | Integration nhiều trang/ID | AC-03, AC-05 |
| DI-03 | Không submit trùng do thao tác lặp | M | E2E click/phím nhanh | AC-08 |
| DI-04 | Atomicity/concurrency của master-detail | C: khi có master-detail | Test transaction/conflict trên backend thật | AC-20, AC-21 |
| REL-01 | Response cũ không ghi đè context mới | M | Test race với response trễ | AC-04, AC-19 |
| REL-02 | Lỗi thành phần tùy chọn được cô lập | M | Inject lỗi widget/API | AC-13 |
| REL-03 | Retry/timeout có giới hạn, không replay không an toàn | M | Fault injection | AC-09 |
| REC-01 | Giữ draft khi lỗi validation/API thông thường | M | Lỗi → sửa → lưu | AC-07 |
| REC-02 | Dirty guard khi đóng và khôi phục tab | M | E2E điều hướng | AC-10, AC-11 |
| REC-03 | Unknown outcome tách biệt failure, theo UX-05 | M | Timeout sau commit mô phỏng | AC-09 |
| SEC-01 | Không có secret, không log/lưu dữ liệu nhạy cảm | M | Review build/config/storage | — |
| SEC-02 | Backend authorization và tenant isolation | C: khi production hoặc multi-tenant | Integration thật, negative access test | AC-02, AC-19 |
| SEC-03 | An toàn XSS/redirect/metadata | M | Negative test, review | — |
| SEC-04 | CSRF/file/CSP | C: khi deploy | Integration triển khai | — |
| SEC-05 | Đánh giá lỗ hổng dependency | M | Review finding theo rủi ro | — |
| SEC-06 | Đồng bộ đa cửa sổ khi logout/tenant/quyền thay đổi (WS-15) | M | E2E hai window | AC-25 |
| A11Y-01 | WCAG 2.2 AA với tiêu chí áp dụng | M | Tự động + thủ công (bàn phím, screen reader, contrast, reflow) | AC-14, AC-16 |
| UXQ-01 | Nhất quán action, feedback, density | M | Review theo kịch bản | AC-27 |
| OBS-01 | Lỗi có category/module/correlation; chẩn đoán an toàn | M | Inject lỗi, kiểm tra log | AC-13 |
| MAINT-01 | TS strict, không vòng phụ thuộc, tuân thủ ranh giới | M | Static check | — |
| MAINT-02 | Có regression test cho luồng quan trọng; tài liệu liên quan cập nhật | M | Review evidence | — |
| SCALE-01 | Thêm module không sửa shell | M | Tích hợp reference module | AC-17 |
| COMP-01 | Luồng quan trọng chạy trên trình duyệt chính | M | Browser matrix | — |
| I18N-01 | VI/JA/EN, Unicode, IME, định dạng locale, timezone (PC-24) | M | IME thủ công + fixture tự động | AC-14, AC-15 |
| RES-01 | Giải phóng tài nguyên khi mở/đóng tab lặp lại (tiêu chí đo được, §8.4) | M | Profiling heap | AC-18 |
| PERF-01 | Không đóng băng UI trong thao tác quan trọng được hỗ trợ (ngưỡng §8.4) | M | Trace + kịch bản | — |

*Ghi chú: v1.0 dùng mã `UX-01` cho NFR, trùng với requirement UX; đổi thành `UXQ-01`. `WS-NFR-01` đổi thành `RES-01`.*

### 8.3 Accessibility và trình duyệt

Contrast chữ thường ≥4.5:1, chữ lớn ≥3:1, non-text cần thiết ≥3:1; focus hiển thị và không bị che; không keyboard trap ngoài modal; label và liên kết lỗi; accessible name; reduced motion; target ≥24px hoặc ngoại lệ hợp lệ; reflow — ngoại lệ chỉ cho grid khi layout hai chiều là cần thiết. Radix không tự đảm bảo tuân thủ.

Trình duyệt chính: Chrome/Edge bản hiện tại và bản major trước đó. Phụ: Firefox/Safari. Mobile: luồng cơ bản responsive; thao tác cảm ứng ERP phức tạp là conditional. Không hỗ trợ IE.

### 8.4 Ngân sách hiệu năng và phương pháp đo (mục tiêu, chưa đo)

**Môi trường tham chiếu**: Windows 11, RAM 8GB, CPU tương đương Core i5 (model chính xác chốt tại D-05), Chrome stable, 1920×1080, production build, mạng 20Mbps/50ms RTT, không extension. Fixture cố định; tách cold/warm; tách thời gian frontend với network/backend.

| Chỉ số | Mục tiêu | Loại gate |
|---|---|---|
| LCP | ≤2.5s | **Lab** trước release; field p75 chỉ theo dõi sau release khi có dữ liệu đại diện |
| INP | ≤200ms | Như trên (lab dùng TBT/interaction trace làm proxy) |
| CLS | ≤0.1 | Như trên |
| Initial JS | ≤300 KiB gzip (entry + chunk bắt buộc của route đầu tiên) | Lab, mỗi build |
| Tương tác local | p95 ≤100ms | Lab |
| Gõ vào form | p95 ≤50ms | Lab |
| Grid 100×20 render | p95 ≤300ms | Lab |
| Scroll | 60 FPS mục tiêu | Lab |
| Không freeze (PERF-01) | Không long task >200ms trong thao tác quan trọng (đề xuất, chốt D-05) | Lab |

**Phương pháp thống kê**: p95 lấy từ **≥100 lần chạy** mỗi kịch bản (30 lần chỉ có 1–2 mẫu ở đuôi, không đủ tin cậy); báo cáo phân phối, median, p95 và phương pháp đo.

**Tiêu chí rò rỉ tài nguyên (RES-01)**: baseline lấy **sau 30 chu kỳ làm nóng** mở → sửa → đóng tab (đã nạp hết chunk lazy và JIT ổn định), forced GC. Sau 50 chu kỳ tiếp theo, forced GC: heap không vượt baseline quá 10%; số DOM node và event listener không vượt baseline quá 5% và không tăng đơn điệu qua các mốc đo. (v1.5: baseline cũ "trước chu kỳ đầu" tính cả chi phí nạp một lần nên luôn trượt dù không rò; xem `docs/proposals/ac-18-heap-baseline.md`.)

**Quy mô kịch bản**: form standard 30 field, advanced 100, complex 300; master-detail 1.000 row (conditional). Grid advanced 1.000×30, virtual 10.000×30, server hàng triệu bản ghi (conditional); spreadsheet 1.000×20 (conditional). Workspace: 12 tab + Overview.

Ngưỡng và thiết bị phải được phê duyệt trước khi dùng làm release gate. Frontend không tự cam kết uptime.

---

## 9. Kịch bản nghiệm thu

| ID | Given / When | Then | Requirement | Scope |
|---|---|---|---|---|
| AC-01 | Session hợp lệ mở deep link | Đúng trang có quyền và đúng tab, không tạo tab trùng | WS-01/02/06 | P0 |
| AC-02 | Không có hoặc bị thu hồi quyền | Route/action bị chặn, dữ liệu protected cũ bị xóa | PC-10/11/12 | P0 + backend thật |
| AC-03 | Search/sort qua 3 trang server | Kết quả khớp toàn query, phân trang ổn định | DG-01/03 | P0 |
| AC-04 | Query cũ chậm trả về sau query mới | Kết quả mới được giữ | DG-03, REL-01 | P0 |
| AC-05 | Chọn row ở trang 1 và 2, rồi đổi filter | Tổng số chọn đúng khi chuyển trang; đổi filter thì selection bị xóa hoặc yêu cầu xác nhận, không mở rộng phạm vi bulk | DG-11/12 | P0 |
| AC-06 | Sửa mã `0000021813` và decimal `128.450` | Round-trip chính xác theo contract | DI-01, DG-10, FM-05 | P0 |
| AC-07 | Form invalid, sau đó lỗi server | Lỗi ánh xạ đúng field, giữ draft, sửa và gửi lại được | FM-11/15 | P0 |
| AC-08 | Double click nút Lưu | Chỉ một lần submit | DI-03, DS-07, FM-18 | P0 |
| AC-09 | Timeout sau khi server đã commit (mô phỏng) | Hiện banner unknown outcome theo UX-05; không có nút gửi lại khi không có idempotency; "Kiểm tra lại" xác định đúng kết quả | UX-05, FM-16, PC-26 | P0 |
| AC-10 | Chuyển hoặc đóng tab dirty; Back trên trình duyệt khi form dirty | Giá trị được giữ; đóng/Back bị guard | WS-05/06/10, FM-19 | P0 |
| AC-11 | Refresh workspace an toàn | Tab có quyền được khôi phục; không hứa khôi phục draft nhạy cảm | WS-11/12 | P0 |
| AC-12 | Session hết hạn khi đang sửa | Reauth không rời trang (hoặc theo phương án D-02), draft còn nguyên, chỉ khôi phục context hợp lệ | FM-20, PC-05 | P0 |
| AC-13 | Một widget ném lỗi | Các chức năng an toàn khác vẫn dùng được; lỗi có correlation ID | REL-02, OBS-01 | P0 |
| AC-14 | Đổi theme/ngôn ngữ | State giữ nguyên; label đúng; contrast đạt ở cả light và dark | DS-01, A11Y-01, I18N-01 | P0 |
| AC-15 | Gõ IME tiếng Nhật trong form và ô search grid | Không biến đổi input hay kích hoạt search trước khi composition kết thúc | FM-07, DG-04 | P0 |
| AC-16 | Chỉ dùng bàn phím với modal/form/grid | Tới được mọi action, focus trả về đúng, không trap ngoài ý muốn | UX-02, A11Y-01 | P0 |
| AC-17 | Thêm manifest module mới | Navigation/route được đăng ký mà không sửa shell | PC-14, SCALE-01 | P0 |
| AC-18 | 30 chu kỳ làm nóng rồi 50 chu kỳ mở/sửa/đóng tab | Đạt tiêu chí RES-01 §8.4 | RES-01, WS-10 | P0 |
| AC-19 | Đổi tenant khi có response đang bay | Không hiển thị dữ liệu context cũ | WS-14, REL-01 | Conditional (P1) |
| AC-20 | Master-detail lỗi validation/commit | Không có transaction một phần ngoài ý muốn | FM-21/22 | P1 |
| AC-21 | Cập nhật đồng thời | Hiển thị conflict, giữ draft | FM-16, DG-21 | Conditional |
| AC-22 | Saved view sau khi schema đổi | Khôi phục cột hợp lệ, bỏ ID không còn tồn tại | DG-08 | P1 |
| AC-23 | Paste vào spreadsheet có cell invalid/read-only | Không có mutation trái phép; lỗi rõ ràng | DG-23 | P2 |
| AC-24 | Import thất bại một phần | Đúng policy, có báo cáo, row lỗi khôi phục được | DG-18 | P1 |
| AC-25 | Hai window cùng session; logout (hoặc mất quyền) ở window A | Window B purge/khóa dữ liệu trong ≤2s và hiện trạng thái tương ứng | WS-15, SEC-06 | P0 |
| AC-26 | Tab `users:list` đang có filter A; mở deep link `users` với filter B | Activate tab có sẵn, áp filter B, xóa selection, không tạo tab mới | WS-03 | P0 |
| AC-27 | Rà soát các màn reference theo checklist | Action, feedback và density nhất quán với UX-03/04/06 | UXQ-01 | P0 |
| AC-28 | Quyền bị thu hồi phía server trong khi window đang mở | Trong chu kỳ PC-12, action bị chặn và cache liên quan bị xóa | PC-12 | P0 + backend thật |
| AC-29 | Chuyển locale sang `vi` với dữ liệu tên dài; sidebar collapsed/expanded; grid nhiều cột | Không chữ nào tràn hay chồng lấn; phần bị cắt có "…" và tooltip; nút không bị cắt chữ | UX-07 | P0 |
| AC-30 | Tab bằng bàn phím qua nút primary, danger, input, checkbox ở light và dark | Focus ring thấy rõ trên mọi control, có khe offset | DS-12, A11Y-01 | P0 |
| AC-31 | Request mất 200ms và 800ms | 200ms: không hiện skeleton; 800ms: skeleton hiện ≥500ms, không nhấp nháy | UX-08 | P0 |
| AC-32 | Chạy với mock adapter; export CSV | Badge MOCK DATA trong header, tiền tố `[MOCK]` ở tiêu đề trang, dòng watermark trong file | UX-15 | P0 |
| AC-33 | Gõ `/` khi focus trong ô nhập; gõ IME rồi nhấn Ctrl/Cmd+S | `/` được nhập bình thường; Ctrl/Cmd+S không kích hoạt khi composition chưa kết thúc | UX-14 | P0 |
| AC-34 | Rà soát từng màn reference theo checklist §2.2.5 (bản v1.5) | Không mục R-01 – R-10 nào trả lời "Có", trừ ngoại lệ R-01 đã ghi ở `docs/decisions.md`; kết quả rà soát lưu cùng evidence | UX-17 | P0 |
| AC-35 | Mở trang list ở độ rộng 1280, 1920 và 2560px | Grid chiếm hết chiều rộng sau sidebar (trừ padding 24px), không có khoảng trống bên phải | SH-06 | P0 |
| AC-36 | Viewer gõ tên một vai trò và một đơn mua hàng vào ô tìm kiếm | Chỉ thấy nhóm kết quả mình có quyền đọc; request không trả bản ghi trái quyền | RA-01 | P1 |
| AC-37 | Có thông báo chưa đọc; mở nó ở window A | Tới đúng bản ghi (hoặc Forbidden nếu mất quyền); số chưa đọc giảm ở cả window B trong ≤2s | RA-03 | P1 |
| AC-38 | Đánh dấu yêu thích một bản ghi, sau đó bản ghi bị xóa hoặc mất quyền đọc | Mục biến mất khỏi sidebar và bảng lệnh; storage chỉ chứa loại + ID | RA-04 | P1 |
| AC-39 | Manager gửi duyệt đơn do chính mình tạo, rồi thử duyệt; duyệt đơn vượt hạn mức | Nút duyệt disable kèm lý do; gọi thẳng API bị từ chối | RA-07 | P1 (mock) |
| AC-40 | Administrator duy nhất thử tự khóa hoặc tự hạ vai trò | Bị chặn ở UI và ở API, có thông báo lý do | RA-06 | P1 (mock) |

### 9.1 Quy tắc evidence

Trạng thái: PASS / FAIL / BLOCKED / NOT RUN / N/A. Mỗi evidence ghi: source revision, môi trường, fixture, kết quả mong đợi/thực tế, link evidence.

- PASS trên mock chỉ chứng minh frontend contract, **không** chứng minh bảo mật hay atomicity ở production.
- Chỉ tái sử dụng evidence khi cùng source/config/fixture/môi trường liên quan; chạy lại các kiểm tra bị ảnh hưởng sau thay đổi.
- Không tạo PASS giả.
- Lớp kiểm chứng: static/type/lint/boundary → behavior/contract có mục tiêu → integration/E2E theo rủi ro → thủ công (visual/accessibility/performance). Đây là nhóm logic, không phải các vòng phê duyệt riêng hay bộ test trùng lặp.
- Tài liệu này không thiết kế CI/CD.

---

## 10. Lộ trình delivery

| Giai đoạn | Nội dung | Điều kiện thoát | Phụ thuộc |
|---|---|---|---|
| 1. Walking skeleton | Shell, theme, router, i18n, mock adapter (kèm mock auth luôn authenticated), một trang chạy được | AC-17; AC-01 với mock session; AC-14 phần state/label (contrast sau D-07) | D-04 |
| 2. Standard administration | Auth/session/permission, cross-window sync, Users list/detail/create/edit/duplicate, grid và form standard | AC-02–AC-09, AC-25, AC-28 (phạm vi mock ghi rõ) | D-02 (phương án PC-05), D-03 (mock contract) |
| 3. Hybrid workspace | Tab, drawer, dirty guard, khôi phục an toàn, race, cleanup | AC-10–AC-13, AC-18, AC-26 | D-06 (chỉ khi muốn bật suspend) |
| 4. MVP hardening | Trình duyệt chính, VI/JA/EN/IME, accessibility, baseline hiệu năng, tài liệu reference | Mọi AC P0 áp dụng; AC-14 đầy đủ; AC-27 | D-05, D-07, D-11 |
| 5. P1 enterprise | Advanced grid, master-detail, schema renderer giới hạn, tenant/audit/notification khi được yêu cầu | AC P1/conditional tương ứng | D-09 |
| 6. P2 | Spreadsheet, dynamic form, job — chỉ khi có use case biện minh | AC P2 tương ứng | — |

Chỉ tách package khi có ít nhất hai ngữ cảnh tái sử dụng chứng minh được giá trị. Reference app không phải ERP đầy đủ. Mỗi slice phải giao hành vi dùng được, không tính bằng số lượng component.

**Quy trình triển khai**: cách làm việc của Claude và sub-agent (dữ liệu mock, đối chiếu thiết kế, cổng tự kiểm, chia việc, báo cáo) nằm ở `CLAUDE.md`; kế hoạch chi tiết 20 bước ánh xạ vào các giai đoạn trên nằm ở `Roadmap.md`. Hai tài liệu này không thay đổi requirement; khi mâu thuẫn, spec thắng.

**Nguyên tắc AI engineering**: đọc phần spec liên quan; tái sử dụng component có sẵn; tôn trọng scope; không tự đặt ra quy tắc nghiệp vụ; không sửa test để cho qua; kiểm chứng hành vi; báo cáo giả định và blocker. Chỉ tạo README, AGENTS, specpack, ADR khi hữu ích; không tạo artifact trùng lặp hay brief dài bắt buộc cho thay đổi nhỏ.

---

## 11. Quyết định đã xử lý và quyết định mở

### 11.1 Quyết định đề xuất

| Vấn đề | Giải pháp đề xuất | Trạng thái |
|---|---|---|
| Màu primary | Xanh ngọc theo V2-01 và `tokens.json` (thay "Blue là primary" của v1.0–v1.3) | Đề xuất (v1.4), chờ D-07 |
| `/create` hay `/new` | `/new` là chuẩn; `new` là từ khóa dành riêng | Đề xuất |
| Schema renderer P1 hay P2 | Renderer giới hạn P1, runtime engine P2 | Đề xuất |
| Phạm vi grid | Standard P0, Advanced P1, Spreadsheet P2 | Đề xuất |
| Catalog component quá lớn | Chỉ build theo nhu cầu vertical slice | Đề xuất |
| Rủi ro vòng đời workspace | WS-10: tab dirty luôn mounted ở MVP; suspend sau spike | Đề xuất (v1.1) |
| Quyền riêng tư của URL | Allowlist query parameter an toàn | Đề xuất |
| Trách nhiệm frontend/backend | Ranh giới tin cậy tường minh; evidence tích hợp thật | Đề xuất |
| Quality gate trùng lặp | Nhóm logic, tái sử dụng evidence hợp lệ | Đề xuất |
| Ưu tiên telemetry | Ghi nhận tối thiểu P0, tích hợp P1 | Đề xuất |
| Feature flag và permission | Tách availability khỏi authorization | Đề xuất |
| Benchmark mơ hồ | Môi trường cố định, ≥100 lần chạy, lab gate | Đề xuất (v1.1) |
| Lưu draft form | Mặc định in-memory; server draft tùy chọn; ngoại lệ PC-05(b) | Đề xuất |
| Phạm vi MVP | Reference app + P0 vertical slice | Đề xuất |
| Đồng bộ đa cửa sổ | WS-15 bắt buộc từ P0 | Đề xuất (v1.1) |
| Unknown outcome UX | Pattern UX-05 | Đề xuất (v1.1) |
| Contrast dark mode | Hover sáng lên, thêm token primary-text | Đề xuất (v1.1) |

### 11.2 Quyết định mở / blocker

| ID | Quyết định | Chặn | Người quyết định (đề xuất) | Hạn |
|---|---|---|---|---|
| D-01 | Phê duyệt phạm vi MVP và các mục hoãn sang P1/P2 | Toàn bộ | Product Owner | Trước giai đoạn 1 |
| D-02 | Chọn auth mode/IdP, chính sách session/token/CSRF, **và phương án reauth giữ draft (PC-05)** | Giai đoạn 2, production | Tech Lead + Security | Trước giai đoạn 2 |
| D-03 | Hợp đồng backend: DTO, query, error, idempotency, version, tenant model, status lookup cho unknown outcome | Giai đoạn 2 (mock), production | Tech Lead + Backend | Trước giai đoạn 2 |
| D-04 | Xác nhận phiên bản, license, độ tương thích của thư viện | Giai đoạn 1 | Tech Lead | Trước giai đoạn 1 |
| D-05 | Chốt thiết bị benchmark, ngưỡng freeze, browser matrix, budget hiệu năng | Giai đoạn 4 | Tech Lead + QA | Trước giai đoạn 4 |
| D-06 | Spike: suspend/restore workspace, IME, grid virtualization, hiệu năng form (trong lúc implementation) | Bật suspend; virtualization | Tech Lead | Giai đoạn 3 |
| D-07 | Phê duyệt palette (kể cả thay đổi v1.1/v1.2 và palette chart), contrast, chính sách branding, bản dịch microcopy JA bởi người bản ngữ | AC-14 đầy đủ | UX/UI Lead | Trước giai đoạn 4 |
| D-08 | Phân loại dữ liệu nhạy cảm; chính sách lưu trữ và thời hạn telemetry | SEC-01, PC-05(b) | Security | Trước giai đoạn 2 |
| D-09 | Quy tắc làm tròn, chính sách import, concurrency, transaction theo nghiệp vụ | Module tương ứng | Product Owner + domain | Khi đưa module vào |
| D-10 | Triển khai reference app và nghiệm thu production (tách riêng) | Production | Product Owner | — |
| D-11 | **Chính sách timezone hiển thị** (tenant / user / browser) và định dạng offset | PC-24, I18N-01 | Product Owner + Tech Lead | Trước giai đoạn 4 |

---

## 12. Tuyên bố phê duyệt

Tài liệu này hợp nhất các thảo luận và đề xuất một baseline duy nhất. Tài liệu **không** khẳng định kết quả benchmark, security audit, chứng nhận accessibility hay kiểm chứng tương thích thư viện; trạng thái implementation và evidence nằm ở `Roadmap.md` và `docs/handover-mvp.md`. Contrast được kiểm trên cặp màu tĩnh, chưa phải kết quả kiểm thử trên UI thật.

Mười định hướng chiến lược đã được thống nhất. Requirement chi tiết, ưu tiên và giải pháp đang chờ phê duyệt theo bảng ở đầu tài liệu. Sau khi phê duyệt, mọi thay đổi với requirement Class M hoặc phạm vi phải có quyết định tường minh và được ghi vào lịch sử phiên bản. Reference app trên mock được dựng song song với bản draft theo yêu cầu của người dùng; việc này không thay cho phê duyệt, và production vẫn bị chặn bởi D-02, D-03, D-10.

---

## Phụ lục A. Ma trận truy vết rút gọn (P0)

| Nhóm requirement | AC kiểm chứng |
|---|---|
| WS-01/02/03/06 | AC-01, AC-26 |
| WS-05/10/12 | AC-10, AC-11, AC-18 |
| WS-15, PC-07/12 | AC-02, AC-25, AC-28 |
| DG-01/03/04 | AC-03, AC-04, AC-15 |
| DG-10/11/12 | AC-05, AC-06 |
| FM-11/15/16/18/20 | AC-07, AC-08, AC-09, AC-12 |
| UX-02/03/04/05/06 | AC-09, AC-16, AC-27 |
| PC-14/15/16/17 | AC-17 |
| DS-01, A11Y-01, I18N-01 | AC-14, AC-15, AC-16 |

Requirement P0 không có AC tương ứng (SEC-01/03/05, MAINT-01/02, COMP-01) được kiểm chứng bằng review/static check theo cột "Kiểm chứng" ở §8.2.

## Phụ lục B. Chuyển mã ID từ v1.0

| v1.0 | v1.1 |
|---|---|
| UX-01 (sidebar) | SH-01 |
| UX-02 / UX-03 / UX-04 | SH-02 / SH-03 / SH-04 |
| UX-05 / UX-06 / UX-07 / UX-08 | UX-01 / UX-02 / UX-03 / UX-04 + UX-06 |
| UX-01 (NFR) | UXQ-01 |
| WS-NFR-01 | RES-01 |
| WS-03 | WS-04 (giới hạn tab); WS-03 mới = xung đột deep link |
| WS-04 | WS-05 |
| WS-05 … WS-08 | WS-06 … WS-09 |
| WS-09 | WS-10 (viết lại chính sách mount) |
| WS-10 … WS-13 | WS-11 … WS-14 |
| DG-01 … DG-05 | DG-11 … DG-18 (tách chi tiết) |

## Phụ lục C. Thay đổi so với v1.0

| # | Thay đổi | Mục |
|---|---|---|
| 1 | Sửa ID trùng `UX-01`; chuẩn hóa hệ thống mã, mọi requirement có Class và Priority | §0, §8.2, Phụ lục B |
| 2 | Thêm bảng phê duyệt, lịch sử phiên bản, thuật ngữ, diễn giải 10 định hướng | Đầu tài liệu, §0.4, §1.1 |
| 3 | Giải quyết mâu thuẫn RHF và giới hạn mount: tab dirty luôn mounted ở MVP | WS-10, §7.3 |
| 4 | Ràng buộc reauth không rời trang khi có draft; phương án thay thế cho IdP chỉ hỗ trợ redirect | PC-05, D-02 |
| 5 | Pattern UX cho unknown outcome | UX-05, FM-16, AC-09 |
| 6 | Đồng bộ logout/tenant/quyền giữa nhiều window | WS-15, SEC-06, AC-25 |
| 7 | Đánh dấu thành phần P1 trên wireframe; header P0 không có search | §2.1, SH-02 |
| 8 | Quy tắc xung đột filter khi deep link trùng identity | WS-03, AC-26 |
| 9 | Route và identity cho Duplicate; `new` là từ khóa dành riêng; định nghĩa context; Overview không tính vào giới hạn tab | §2.3, WS-04 |
| 10 | Selection qua nhiều trang | DG-12, AC-05 |
| 11 | Cơ chế phát hiện thay đổi quyền giữa phiên | PC-12, AC-28 |
| 12 | Chính sách timezone hiển thị | PC-24, D-11 |
| 13 | IME cho ô search của grid | DG-04, AC-15 |
| 14 | Export mặc định UTF-8 có BOM | DG-17 |
| 15 | Tiêu chí rò rỉ đo được; ≥100 lần chạy cho p95; tách gate lab và theo dõi field | §8.4, RES-01 |
| 16 | Palette: dark hover `#2E6BEF`, token `primary-text`, light success `#166534`, light warning `#A14A08`; ghi chú dùng border | §3.1 |
| 17 | Chiến lược tải Noto Sans JP; line-height riêng cho `ja` | §3.1 |
| 18 | Page size P0 tối đa 100; 200 cần virtualization | DG-05 |
| 19 | Lộ trình nêu rõ phụ thuộc và subset AC | §10 |
| 20 | Thống nhất ngôn ngữ tiếng Việt; sửa lỗi định dạng cây thư mục | Toàn bộ, §7.1 |
| 21 | Bổ sung ma trận truy vết AC ↔ requirement | §9, Phụ lục A |

## Phụ lục D. Thay đổi so với v1.1

| # | Thay đổi | Mục |
|---|---|---|
| 1 | Bổ sung token: placeholder, disabled, secondary, danger-solid, status-border, row-hover/selected/indicator, scrim, mock, primary-hover-ring | §3.1 |
| 2 | Dark `control-border` đổi `#71717A` → `#80808A` (3.08 → 3.81 trên surface-muted) | §3.1 |
| 3 | Quy định focus ring 2px + offset 2px; selected row và status không chỉ dựa vào màu nền | §3.1, DS-12, DS-13 |
| 4 | Palette chart 6 slot, đã chạy validator light/dark; quy tắc nhãn trực tiếp ở light | §3.1, DS-10 |
| 5 | Quy tắc độ dài chữ đa ngôn ngữ, timing loading, toast | UX-07, UX-08, UX-09 |
| 6 | Bố cục form, đánh dấu bắt buộc theo locale, hiển thị lỗi field | UX-10, UX-11 |
| 7 | Guideline và mẫu microcopy VI/JA/EN | UX-12, §2.2.2 |
| 8 | Ví dụ định dạng ngày/số/tiền theo locale | UX-13, §2.2.3 |
| 9 | Danh sách phím tắt và quy tắc tránh xung đột | UX-14, §2.2.4 |
| 10 | Nhãn dữ liệu mock | UX-15 |
| 11 | Phản hồi hover ở dark mode | UX-16 |
| 12 | Kiểm tra palette bắt buộc khi thay đổi | DS-14 |
| 13 | Kịch bản nghiệm thu mới AC-29 – AC-33 | §9 |

Trang design system tham chiếu (token, component mẫu ở light/dark) được dựng kèm bản v1.2 để team duyệt trực quan trong D-07.

## Phụ lục E. Thay đổi so với v1.2

| # | Thay đổi | Mục |
|---|---|---|
| 1 | Nguyên tắc không UI/UX dư thừa | UX-17 |
| 2 | Checklist rà soát R-01 – R-10, áp dụng cho mọi màn hình | §2.2.5 |
| 3 | Trang list/grid chiếm 100% chiều rộng; giới hạn độ rộng chỉ cho khối nội dung bên trong | SH-06 |
| 4 | Kịch bản nghiệm thu AC-34, AC-35 | §9 |
| 5 | Tham chiếu `CLAUDE.md` (quy trình) và `Roadmap.md` (20 bước) | §10 |

Nguồn gốc: rà soát màn Users reference — panel "Thông tin bản ghi" lặp thông tin chưa lưu với footer và chiếm một cột chỉ cho metadata (vi phạm R-01, R-02, R-10); vùng nội dung bị giới hạn 1400px để lại khoảng trống bên phải ở màn hình rộng (SH-06). Cả hai đã được sửa trên màn reference.

## Phụ lục F. Thay đổi so với v1.4 (v1.5)

Mọi mục dưới đây là gỡ mâu thuẫn hoặc ghi lại điều đã dựng, trừ mục 4 đổi chữ một tiêu chí Class M.

| # | Thay đổi | Lý do | Mục |
|---|---|---|---|
| 1 | Bảng token §3.1 chép theo `tokens.json`; bỏ các tỉ lệ contrast chép tay; primary là xanh ngọc; nhãn mock vàng nâu; thêm nhóm sidebar và ô số | §3.1 còn palette Blue/Slate của v1.2, trái với §3.0 và với `tokens.json` (nguồn duy nhất) | §3.1, §11.1 |
| 2 | Phông hệ thống, bỏ chiến lược tải Noto Sans JP; thang radius 4/6/8 | Trái với V2-07 và V2-02 | §3.1 |
| 3 | Checklist §2.2.5 viết lại thành một bảng đang hiệu lực; AC-34 theo bảng mới | v1.4 nói "chỉ R-01 và R-06 còn hiệu lực" nhưng AC-34 vẫn đòi đủ R-01…R-10 | §2.2.5, AC-34, V2-06 |
| 4 | Baseline heap RES-01 lấy sau 30 chu kỳ làm nóng; thêm ngưỡng 5% cho DOM node và listener | Baseline cũ tính cả chi phí nạp một lần, luôn trượt dù không rò | §8.4, AC-18 |
| 5 | §1.3.1 liệt kê phạm vi reference app đã dựng; thêm RA-01…RA-08 và AC-36…AC-40 | Phần P1 đã dựng không có requirement hay AC nào để kiểm | §1.3.1, §6.6, §9 |
| 6 | Wireframe và SH-03: breadcrumb trong vùng nội dung, có footer, có ô lọc menu | Trái với shell v2 đã duyệt ở Bước 33 | §2.1 |
| 7 | Bỏ câu "chưa implementation" và "không cho phép bắt đầu viết source code" | Không còn đúng; thay bằng trỏ tới Roadmap và bản bàn giao | Đầu tài liệu, §12 |
| 8 | Sửa thứ tự đánh số Phụ lục E | Lỗi trình bày | Phụ lục E |
| 9 | PC-31 nêu rõ trường lọc, liên kết tới bản ghi và quyền xuất của nhật ký | Trước đó không có gì để kiểm màn Nhật ký | PC-31 |

Chưa đổi và vẫn mở: D-01 … D-11. Palette chart chưa được validator chạy lại trên nền v2 (gắn D-07).

### Thay đổi v1.6 (so với v1.5)

| # | Thay đổi | Lý do | Chỗ sửa |
|---|---|---|---|
| 1 | Thang bo góc 4/6/8 → 6/10/14; bóng card và lớp nổi tỏa rộng, nhạt hơn | Chủ dự án yêu cầu giao diện mềm mại hơn | V2-02, §3.1 |
| 2 | Thêm V2-08: chuyển trạng thái 150ms, lớp nổi hiện dần 140ms, tôn trọng reduced motion | Như trên; không trái V2-04 vì chỉ đáp lại thao tác | §3.0 |
| 3 | Ô số: nền Card, màu solid chỉ còn ở ô icon | Khối màu đặc là phần gắt nhất của màn Tổng quan | V2-01 |
| 4 | Nhật ký lọc được theo khoảng ngày; bộ lọc của grid có thêm kiểu ô ngày | Điều kiện "khi grid có filter ngày" của v1.5 đã đạt | PC-31 |
