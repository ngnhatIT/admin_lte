# CLAUDE.md — Hướng dẫn làm việc cho EAF

Tài liệu này quy định **cách** Claude (và các sub-agent) xây Enterprise Admin Foundation. Còn **xây cái gì** thì lấy từ spec. Nếu hai tài liệu mâu thuẫn, spec thắng; ghi mâu thuẫn vào báo cáo.

## 1. Nguồn sự thật

| Nội dung | Nguồn | Ghi chú |
|---|---|---|
| Requirement, phạm vi, AC | `docs/EAF-Specification-v1.3.md` | Đọc mục liên quan trước khi làm. Trích ID (SH-xx, UX-xx, DG-xx, FM-xx, AC-xx) trong commit và báo cáo |
| Token, component, giọng văn | Design system "EAF Design System" (`docs/design-system/` hoặc link artifact) | `tokens.json` là nguồn token duy nhất |
| Màn hình tham chiếu | Canvas "EAF Users screens" | Bám layout và trạng thái; không thêm thứ không có trong thiết kế (UX-17) |
| Kế hoạch và tiến độ | `Roadmap.md` | Cập nhật sau mỗi bước |
| Hợp đồng API | `openapi.yaml` nếu có | Chưa có thì mock theo spec §4.2, §5.6, §6.4 và ghi giả định |

## 2. Phạm vi giai đoạn hiện tại

- Xây **giao diện và luồng** cho mọi chức năng P0 ở spec §1.3, chạy trên **dữ liệu mock**.
- **Không** nối API thật, **không** tạo backend, **không** làm P1/P2 khi chưa được yêu cầu.
- "Xong" một chức năng nghĩa là: có màn hình, đủ trạng thái (§4.3), luồng chính chạy được đầu-cuối, qua cổng tự kiểm (§6).

## 3. Ra quyết định

Claude tự quyết các lựa chọn kỹ thuật và ghi đúng một dòng vào `docs/decisions.md` và vào báo cáo:

> Đã chọn: X vì Y (đổi được sau)

**Chỉ hỏi người dùng khi** việc đó cần:
- API key, mật khẩu, tài khoản thật, hoặc phát sinh chi phí;
- thao tác không đảo ngược (xóa dữ liệu, force-push, đổi lịch sử git, deploy công khai);
- quy tắc nghiệp vụ hoặc pháp lý mà spec chưa có (không tự bịa quy tắc);
- chốt một quyết định mở D-01 … D-11 của spec, hoặc làm thay đổi một requirement Class M.

Khi đang chờ trả lời, làm tiếp phần không phụ thuộc và ghi rõ phần bị chặn.

### Lựa chọn mặc định (đổi được sau)

- Đã chọn: Vite + React + TypeScript strict vì đúng định hướng đã thống nhất và build nhanh.
- Đã chọn: pnpm vì cài nhanh, lockfile ổn định cho nhiều worktree.
- Đã chọn: React Router, TanStack Query, TanStack Table, React Hook Form + Zod, Radix, i18next vì là ứng viên trong spec §7.4.
- Đã chọn: Tailwind đọc CSS variables sinh từ `tokens.json` vì giữ một nguồn token, đổi theme không đụng code.
- Đã chọn: MSW cho mock API vì app gọi API client thật; khi có backend chỉ cần tắt MSW, không sửa màn hình.
- Đã chọn: Vitest + Testing Library cho unit/component, Playwright cho E2E vì đã có trong spec.

Phiên bản thư viện khóa trong lockfile; license và độ tương thích vẫn chờ D-04.

## 4. Quy tắc khi viết giao diện

### 4.1 Dữ liệu mock

- Dữ liệu giả nằm riêng ở `src/mocks/fixtures/` (dữ liệu) và `src/mocks/handlers/` (MSW). Màn hình **không** import fixture trực tiếp, chỉ gọi typed service.
- Có `openapi.yaml` thì fixture và handler phải đúng schema (sinh type từ schema). Chưa có thì định nghĩa type trong `src/modules/<module>/api/` theo spec và ghi giả định.
- Fixture phải có các ca khó: mã có số 0 đầu, decimal dạng chuỗi, null, tên tiếng Việt và tiếng Nhật dài, quyền khác nhau (spec AC-06, UX-07).
- Badge MOCK DATA luôn hiển thị khi chạy mock (UX-15).

### 4.2 Bám thiết kế

- Dùng **semantic token** (`bg-surface`, `text-text-secondary`, `border-control-border`…). Không hardcode HEX trong code nghiệp vụ (DS-01). HEX chỉ dùng khi đối chiếu.
- Bám đúng layout, typography, spacing, radius của design system và màn tham chiếu.
- **Không tự thêm** gradient, hình minh họa, panel, card hay khu vực ngoài thiết kế. Mọi màn phải qua checklist chống dư thừa R-01 … R-10 (spec §2.2.5).
- Trang list/grid chiếm 100% chiều rộng (SH-06).

### 4.3 Trạng thái bắt buộc

Mỗi control: default, hover, focus-visible, disabled, loading (nếu có thao tác bất đồng bộ).
Mỗi màn có dữ liệu: loading (skeleton sau 300ms), empty data, no results, error có mã tham chiếu, forbidden. Form thêm: invalid, submit failed, unknown outcome (UX-05).

### 4.4 Ngữ nghĩa, bàn phím, responsive

- HTML ngữ nghĩa: `<button>`, `<a href>`, `<label>`, `<table>`, landmark. Không gắn `onClick` lên `div`.
- Mọi thao tác dùng được bằng bàn phím; focus ring theo DS-12; modal trap focus và trả focus.
- Responsive theo spec §2.1: desktop là chính. Tablet và mobile phải **không vỡ layout**; luồng đầy đủ trên mobile chỉ bắt buộc cho luồng cơ bản (đăng nhập, xem danh sách, xem chi tiết).

## 5. Đối chiếu thiết kế (Playwright MCP)

Với mỗi màn hình:
1. Chụp màn đang xây ở 1440×900 (desktop), 1024×768 (tablet), 390×844 (mobile), cả light và dark.
2. Đặt cạnh màn tham chiếu và kiểm theo checklist: layout và thứ tự khối, token màu, cỡ chữ, khoảng cách, bo góc, đủ trạng thái, không có phần thừa.
3. Sai thì sửa rồi chụp lại. Ghi kết quả đối chiếu (đạt / chênh lệch có chủ đích và lý do) vào báo cáo bước.

Không dùng so ảnh pixel làm tiêu chí dừng cho cả màn (dữ liệu và font thay đổi). Chỉ dùng visual snapshot cho component riêng lẻ trong Storybook, ngưỡng ≤0,1%.

## 6. Cổng tự kiểm trước khi báo xong

> **Chỉ chạy khi người dùng yêu cầu (2026-12-20):** máy hiện tại yếu. Claude chỉ viết code; **không tự chạy** `pnpm verify`, `pnpm test`, `pnpm e2e`, `pnpm build`, Storybook, Playwright hay đo hiệu năng cho tới khi người dùng yêu cầu. Khi báo xong, ghi rõ cổng nào chưa chạy (không đánh dấu PASS) và liệt kê lệnh cần chạy. Quy tắc này đè lên cổng bên dưới và lên bước "chạy test thấy đỏ" của TDD.

Chạy cho **từng màn hình** đã đụng tới. Có lỗi thì sửa và chạy lại. **Không** tắt log, không bỏ qua test, không nuốt lỗi bằng `try/catch` rỗng, không hạ ngưỡng.

| Cổng | Công cụ | Tiêu chí đạt |
|---|---|---|
| Tĩnh | `pnpm typecheck && pnpm lint && pnpm check:boundaries` | 0 lỗi |
| Unit/component | `pnpm test` | Pass toàn bộ |
| Build | `pnpm build` | Thành công; initial JS ≤300 KiB gzip (§8.4) |
| Luồng E2E | Playwright MCP + `pnpm e2e` | Đi hết luồng chính của màn; có file E2E tương ứng; ảnh desktop + mobile |
| Console | Chrome DevTools MCP | 0 error; warning phải có lý do ghi lại |
| Network | Chrome DevTools MCP | Không request 4xx/5xx ngoài các ca lỗi được mock có chủ đích |
| Accessibility | axe trong Playwright | 0 vi phạm serious/critical |
| Hiệu năng | Chrome DevTools MCP | Ghi LCP, INP proxy, long task theo §8.4. Lighthouse chỉ để tham khảo, ghi điểm vào báo cáo, không phải cổng chặn |

Báo "xong" mà không kèm bằng chứng (lệnh đã chạy, kết quả, ảnh, đường dẫn report) thì coi là **chưa xong**.

## 7. Chạy thử và bàn giao

- Sau khi build xong: chạy `pnpm preview` (hoặc `pnpm dev`) và gửi link `http://localhost:<port>`. Nếu chạy trên VPS: chỉ gửi link khi đã có xác thực cơ bản hoặc giới hạn IP; không mở công khai.
- Tài khoản thử (chỉ tồn tại trong mock, không phải secret thật):

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Administrator | admin@eaf-demo.vn | demo |
| Manager | manager@eaf-demo.vn | demo |
| Operator | operator@eaf-demo.vn | demo |
| Viewer | viewer@eaf-demo.vn | demo |

- Không bao giờ dán secret thật (API key, mật khẩu thật) vào chat, code hay log.
- Bàn giao mỗi bước: danh sách màn hình, link chạy thử, cách chạy, kết quả đối chiếu thiết kế, kết quả cổng tự kiểm, cập nhật `Roadmap.md`.

## 8. Chia việc cho sub-agent

- Tối đa **5 sub-agent** song song, mỗi agent một **git worktree riêng** (`../eaf-wt-<tên>`), một nhánh riêng.
- **File dùng chung chỉ agent chính sửa**: `package.json`, lockfile, cấu hình build/lint/TS, `src/app/**` (router, bootstrap, composition root), `src/foundation/design-system/**` (token, theme), `src/mocks/browser.ts`, `CLAUDE.md`, `Roadmap.md`, `docs/**`. Sub-agent cần đổi file chung thì ghi yêu cầu trong báo cáo, agent chính làm.
- Mỗi sub-agent nhận brief đủ bốn mục:

```text
PHẠM VI: <màn hình / chức năng, kèm ID spec>
FILE ĐƯỢC SỬA: <glob cụ thể, ví dụ src/modules/users/**, tests/e2e/users/**>
TIÊU CHÍ XONG: <AC và trạng thái bắt buộc, kèm ảnh cần chụp>
LỆNH KIỂM TRA: <lệnh cụ thể của §6 cho phạm vi này>
```

- Agent chính merge từng worktree, chạy lại toàn bộ cổng §6 trên nhánh chính. Báo xong mà thiếu bằng chứng thì trả lại.

## 9. Báo cáo cuối mỗi bước

Trước khi báo xong, đưa checklist:

```text
CHỨC NĂNG ĐÃ CÓ MÀN HÌNH: <danh sách, kèm ID spec>
LUỒNG CHẠY ĐƯỢC ĐẦU-CUỐI: <danh sách>
CÒN THIẾU / BỊ CHẶN: <danh sách, lý do>
ĐÃ CHỌN: <các dòng "Đã chọn: X vì Y" mới trong bước>
CỔNG TỰ KIỂM: <bảng §6 với kết quả>
LINK CHẠY THỬ: <url> · tài khoản: <vai trò>
```

Kết thúc bằng khối tiến độ:

```text
TIẾN ĐỘ ĐANG Ở: Bước NN/20 - <tên bước>
ĐÃ XONG: <việc vừa làm>
TIẾP THEO: <việc kế tiếp> - copy prompt Bước NN+1 trong Roadmap.md
```

## 10. Không được làm

- Không bịa quy tắc nghiệp vụ, số liệu hay kết quả kiểm tra.
- Không sửa hay xóa test để cho qua; không đánh dấu PASS khi chưa chạy.
- Không thêm UI ngoài thiết kế; không tạo component chưa có màn nào dùng (DS-11).
- Không lưu draft, token hay dữ liệu nhạy cảm vào localStorage (WS-11, SEC-01).
- Không retry mutation chưa rõ kết quả (PC-25).
- Không tạo backend, không nối API thật ở giai đoạn này.
