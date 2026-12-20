# EAF v2 — Nâng cấp UI/UX và mở rộng chức năng, học theo AdminLTE v4

Ngày: 2026-12-20 · Trạng thái: chờ duyệt · Nguồn tham khảo: https://adminlte-v4.netlify.app

## 1. Ý định và lý do

Người dùng thấy EAF hiện tại "quá sơ sài" và muốn "đập đi xây lại". Bằng chứng: màn Tổng quan (`docs/evidence/step-24/overview.png`) chỉ có 2 ô số, 1 danh sách nhật ký, 1 nút; gần như không màu, không icon, không biểu đồ.

Nguyên nhân chính không phải code thiếu mà là **luật của spec**: UX-17 + checklist R-01…R-10 (§2.2.5) cấm panel lấp chỗ, cấm trang trí, và nhận diện "sổ sách" V-01…V-07 (§3.0) cố ý tối giản. Người dùng đã chọn **phương án A: nới mạnh các luật này, theo tinh thần AdminLTE** (màn "đầy", nhiều màu, icon, biểu đồ, card có công cụ, header có thông báo và tìm kiếm, sidebar mini + lọc menu).

Người dùng giao toàn quyền cách làm cho Claude ("cứ tiến hành theo cách bạn thấy ổn nhất").

## 2. Mục tiêu, không làm, phản mục tiêu

**Mục tiêu**
- G1. Nhận diện thị giác mới, giàu như AdminLTE: sidebar tối, card có header/công cụ, ô số màu kèm icon, biểu đồ, avatar, badge đếm.
- G2. Shell mới theo bố cục AdminLTE: sidebar (logo, khối người dùng, ô lọc menu, chế độ mini, menu nhiều cấp, badge số), header (nút thu sidebar, tìm kiếm, thông báo, toàn màn hình, ngôn ngữ, giao diện sáng/tối/tự động, menu người dùng), dải tiêu đề trang có breadcrumb bên phải, footer.
- G3. Tổng quan dạng dashboard thật: 4 ô số, biểu đồ, hoạt động gần đây dạng timeline, người dùng mới, bảng tóm tắt.
- G4. Làm lại giao diện **mọi màn đã có**: Users (danh sách, chi tiết, tạo/sửa), Sản phẩm, Vai trò, Nhật ký, Cài đặt, Hồ sơ, Đăng nhập, 404/403.
- G5. Thêm chức năng còn thiếu, lấy từ P1 của spec §1.3 có tương ứng trong AdminLTE: trung tâm thông báo, tìm kiếm toàn cục, yêu thích và gần đây, Báo cáo (biểu đồ + bộ lọc kỳ + xuất CSV), Hồ sơ giàu hơn (avatar upload, tab hoạt động), Quên mật khẩu (mock), trang lỗi 500/bảo trì, Đơn mua hàng (master-detail).

**Không làm**
- Calendar, Kanban, Chat, Mailbox, Invoice, Pricing, Gallery, File manager, FAQ: không phục vụ một khung quản trị doanh nghiệp, không có trong spec.
- 3 biến thể dashboard, 12 trang "layout options", Theme generator, RTL: là trang demo của template, không phải chức năng.
- Backend, API thật (vẫn MSW theo CLAUDE.md §2).

**Phản mục tiêu** (làm xong mà dính những điều này là thất bại)
- Màn đẹp nhưng gãy phần máy: workspace tab, dirty guard, unknown outcome, phân quyền, đồng bộ đa cửa sổ. 625 E2E hiện có phải tiếp tục pass; được sửa selector/ảnh khi giao diện đổi, **không** được hạ khẳng định.
- Mất accessibility: axe 0 serious/critical, bàn phím, focus ring vẫn giữ.
- Bản sao AdminLTE: không dùng tên, logo, ảnh, CSS của AdminLTE; học bố cục và mẫu tương tác, tự vẽ bằng token và component của EAF.
- Trông "template AI chung chung" (phản hồi cũ ở decisions.md khi bỏ Soft Structuralism): không gradient tím-xanh, không bo viên thuốc khắp nơi.
- Initial JS vượt 300 KiB gzip (§8.4).

## 3. Ràng buộc

- Giữ nguyên quy tắc CLAUDE.md: semantic token, không HEX trong code nghiệp vụ, `tokens.json` là nguồn token duy nhất, i18n VI/JA/EN, badge MOCK DATA, cổng tự kiểm §6 cho từng màn.
- Requirement Class M bị đổi (người dùng đã duyệt bằng việc chọn A): UX-17 và R-01…R-10 (§2.2.5), V-01…V-07 (§3.0), SH-02 (header có search). Phải cập nhật spec thành v1.4 và ghi `docs/decisions.md` trước khi code.
- Thư viện biểu đồ là dependency mới, nằm trong chờ duyệt license D-04 như mọi thư viện khác.
- Quy tắc nghiệp vụ chưa có trong spec không được bịa (CLAUDE.md §3).

## 4. Các cách đã cân nhắc

| Cách | Đánh đổi | Kết luận |
|---|---|---|
| 1. Viết lại toàn bộ repo mới | Sạch, nhưng mất grid/form/workspace/auth/mock cùng 625 E2E; nhiều tuần chỉ để quay về chỗ cũ | Loại |
| 2. **Giữ phần máy, làm lại phần nhìn, thêm chức năng theo đợt** | Phần máy đã kiểm chứng; phải đi qua từng màn để đổi giao diện | **Chọn** (Claude chọn, người dùng giao quyền) |
| 3. Đặt CSS/Bootstrap của AdminLTE lên React | Nhanh ra dáng AdminLTE, nhưng hai hệ style song song với Tailwind + Radix, phá `tokens.json`, dính phản mục tiêu "bản sao" | Loại |

## 5. Thiết kế

### 5.1 Design system v2 (`tokens.json`, `src/foundation/ui/**`)
- Bảng màu (Claude quyết): giữ xanh ngọc làm màu thương hiệu; thêm bộ màu solid cho ô số/biểu đồ (info, success, warning, danger, và 2 màu phụ), mỗi màu có cặp nền/chữ đạt contrast; sidebar tối ở cả light và dark; bóng nhẹ cho card; bo góc 6px cho card, 4px cho control. Palette biểu đồ 6 màu phân biệt được với người mù màu (qua `tokens:contrast`).
- V-01…V-07 và R-01…R-10 được thay bằng bộ luật V2 dưới đây; duyệt bản thiết kế này là duyệt luôn bộ luật (chép nguyên văn vào spec v1.4 §3.0 và §2.2.5):
  - V2-01 Sidebar tối, vùng nội dung sáng (dark mode: cả hai tối, sidebar tối hơn). Một màu thương hiệu (xanh ngọc) cho hành động chính; màu solid khác chỉ dùng cho ô số, biểu đồ, badge trạng thái.
  - V2-02 Nội dung đặt trong `Card` (viền 1px + bóng nhẹ, bo 6px); control bo 4px; không nút viên thuốc trừ badge đếm.
  - V2-03 Icon được dùng rộng rãi ở menu, ô số, header card, timeline; mỗi icon phải cùng nghĩa với chữ bên cạnh, không icon đứng một mình thiếu accessible name.
  - V2-04 Không gradient, không hình minh họa, không ảnh nền, không animation khi mở trang (giữ từ V-03, chống "template AI").
  - V2-05 Dashboard và trang chi tiết được phép nhiều khối song song, nhưng mỗi khối phải hiện dữ liệu thật của mock; không khối giữ chỗ, không số liệu bịa.
  - V2-06 Thông tin vẫn không lặp ở hai chỗ trên cùng màn trừ ngoại lệ đã ghi (R-01 cũ giữ lại); không nút người dùng không có quyền (R-06 cũ giữ lại).
  - V2-07 Giữ V-04 (font hệ thống, tabular-nums), V-05 (trạng thái có icon + chữ), V-07 (MOCK DATA màu vàng nâu).
- Component mới, mỗi cái có story + test, chỉ tạo khi có màn dùng (DS-11): `Card` (header, công cụ thu gọn/phóng to, footer), `StatBox` (ô số màu + icon + link "Xem thêm"), `Avatar` (ảnh hoặc chữ cái đầu), `DropdownMenu` (Radix), `Tabs` (Radix), `Progress`, `Timeline`, `Chart` (bọc thư viện, có bảng dữ liệu ẩn cho screen reader).
- Thư viện biểu đồ (Claude quyết): Recharts, nạp lazy theo route nên không vào initial JS. Đổi được sau.

### 5.2 Shell v2 (`src/foundation/shell/**`)
```
┌───────────────┬──────────────────────────────────────────────────────────┐
│ ▣ EAF         │ ☰  [🔍 Tìm kiếm… Ctrl+K]   MOCK  🔔3  ⛶  VI▾  ◐▾  (AV)▾ │
│ (AV) Quản trị │──────────────────────────────────────────────────────────│
│ [Lọc menu…]   │ [Tổng quan] [Người dùng ×] [Chi tiết · Lê Văn A ×]        │
│ ★ Yêu thích   │──────────────────────────────────────────────────────────│
│ ◷ Gần đây     │ Người dùng                     Trang chủ / Người dùng     │
│ ▸ Tổng quan   │ ┌────────────────────────────────────────────────────┐   │
│ ▾ Nghiệp vụ   │ │ card nội dung                                      │   │
│   Người dùng  │ └────────────────────────────────────────────────────┘   │
│   Sản phẩm    │                                                          │
│   Đơn mua hàng│──────────────────────────────────────────────────────────│
│ ▾ Quản trị …  │ © EAF · v2.0 · MOCK DATA                                  │
└───────────────┴──────────────────────────────────────────────────────────┘
```
- Sidebar: tối, mini (chỉ icon, tooltip + flyout khi hover), lọc menu không dấu, tối đa 3 cấp (SH-01), không badge số trên menu nghiệp vụ (chưa có quy tắc đếm "việc cần làm"); badge chỉ ở chuông thông báo. Mobile: off-canvas như hiện tại.
- Header: ô tìm kiếm mở trang kết quả (Enter) hoặc bảng lệnh (Ctrl+K); chuông thông báo; toàn màn hình (Fullscreen API, ẩn nếu trình duyệt không hỗ trợ); menu người dùng (Hồ sơ, Cài đặt, Đăng xuất) thay nút đăng xuất ở chân sidebar; giao diện thêm "Tự động".
- Workspace tab giữ nguyên hành vi, chỉ đổi giao diện.
- Dải tiêu đề trang: tiêu đề trái, breadcrumb phải (breadcrumb rời header xuống đây).

### 5.3 Tổng quan v2 (`src/modules/overview/**`)
```
[ 1.204 Người dùng ][ 134 Đã khóa ][ 320 Sản phẩm ][ 32 Ngừng bán ]   ← StatBox màu, chỉ đếm theo trạng thái sẵn có (không cần ngưỡng tồn kho)
[ Biểu đồ: người dùng mới 12 tháng (area) ──────── ][ Sản phẩm theo danh mục (donut) ]
[ Hoạt động gần đây (timeline) ─────────────────── ][ Người dùng mới (avatar list)  ]
[ Đơn mua hàng mới nhất (bảng 5 dòng)  — khi module PO đã có ]
```
Mỗi khối theo quyền (khối không có quyền thì không hiện), lỗi một khối không làm hỏng khối khác (AC-13 giữ nguyên). Số liệu từ endpoint mock mới `/overview` mở rộng.

### 5.4 Làm lại các màn đã có
Đặt nội dung vào `Card`, thêm avatar vào danh sách/chi tiết Users, thanh công cụ grid trong header card, trang chi tiết theo mẫu Profile của AdminLTE (cột trái avatar + thông tin chính, cột phải `Tabs`: Thông tin / Hoạt động / Quyền). Đăng nhập theo mẫu "login box" giữa màn. Không đổi luồng, không đổi quyền.

### 5.5 Chức năng mới

| Chức năng | Màn / vị trí | Ghi chú |
|---|---|---|
| Thông báo (P1 Core) | Chuông header (10 mới nhất, đánh dấu đã đọc) + `/notifications` (danh sách, lọc đã đọc/chưa đọc) | Mọi vai trò có chuông. Giả định mock (Claude quyết, đổi được): (a) mọi người dùng nhận thông báo khi tài khoản của chính mình bị sửa/khóa/đổi vai trò; (b) người có `audit.read` nhận thêm khi có người dùng/vai trò bị tạo/xóa và khi có thao tác bị từ chối 403. Không có loại "cần hành động"/"kết quả job" (chưa có nghiệp vụ). Polling 30s, đồng bộ đa cửa sổ bằng kênh có sẵn |
| Tìm kiếm toàn cục (P1 Shell) | Ô header + `/search?q=` nhóm theo Người dùng / Sản phẩm / Vai trò / Đơn mua hàng | Chỉ trả loại người dùng có quyền đọc; q không lưu storage (SEC-01) |
| Yêu thích, Gần đây (P1 Shell) | Nhóm trong sidebar + bảng lệnh | Lưu localStorage theo user, **chỉ route + ID** (không lưu tên, theo WS-11/SEC-01); nhãn tra lúc hiển thị qua query sẵn có; bản ghi đã xóa hoặc mất quyền thì ẩn mục và dọn khỏi danh sách. Tối đa 10 mỗi loại |
| Báo cáo (P1 Reference app) | `/reports` | Chọn kỳ (tháng/quý/năm), 3 biểu đồ (người dùng mới, sản phẩm theo danh mục/trạng thái, thao tác theo loại từ nhật ký), bảng số liệu, xuất CSV qua `csvCell` sẵn có; quyền mới `reports.read` (mock: Administrator, Manager) |
| Hồ sơ v2 | `/account` | Avatar upload (ảnh ≤1 MB, PNG/JPEG, chỉ giữ ở mock DB), tab Hoạt động của tôi từ nhật ký |
| Quên mật khẩu | `/forgot-password` từ trang đăng nhập | Mock: luôn báo "nếu email tồn tại, đã gửi hướng dẫn" (không lộ email có tồn tại hay không) |
| Trang lỗi | 500, bảo trì | Bổ sung bên cạnh 404/403 đã có |
| Đơn mua hàng (P1 Reference app) | `/purchase-orders` danh sách, chi tiết, tạo/sửa master-detail (dòng hàng chọn từ Sản phẩm) | **Bị chặn phần quy tắc nghiệp vụ**, xem §6 |

### 5.6 Thứ tự làm (mỗi đợt thành các bước 32+ trong Roadmap.md, mỗi bước qua cổng §6)
1. Spec v1.4 + decisions.md + design system v2 (token, component mới, Storybook).
2. Shell v2.
3. Tổng quan v2 + làm lại toàn bộ màn đã có + Đăng nhập/Quên mật khẩu/trang lỗi.
4. Thông báo, tìm kiếm toàn cục, yêu thích/gần đây.
5. Báo cáo, Hồ sơ v2.
6. Đơn mua hàng (khi có quy tắc nghiệp vụ).

**Điểm dừng duyệt:** cuối đợt 2, gửi ảnh Storybook (component V2) + shell + Tổng quan khung ở 1440/390, light/dark để người dùng duyệt nhìn trước khi làm lại hơn 10 màn ở đợt 3. Từ đó các ảnh đã duyệt là màn tham chiếu cho đối chiếu CLAUDE.md §5 (thay canvas chưa có).

Đợt 3 và 4 có thể chia sub-agent theo module (CLAUDE.md §8); đợt 1–2 do agent chính làm vì đụng file dùng chung.

## 6. Còn để ngỏ

Claude tự quyết (ghi "Đã chọn" vào decisions.md khi làm): giá trị màu cụ thể, kích thước sidebar mini, nội dung từng biểu đồ trong khuôn §5.3, cách sinh dữ liệu mock 12 tháng, tên file/thư mục, giả định thông báo ở §5.5, cách lưu yêu thích/gần đây.

Chưa đo: dung lượng initial JS sau shell v2 (hiện 81 KiB gzip, ngân sách 300); đo ở cuối đợt 2.

Cần người dùng chốt trước khi làm đợt 6: quy tắc Đơn mua hàng (trạng thái và chuyển trạng thái, ai duyệt, hạn mức duyệt, thuế và làm tròn theo D-09).
