# Enterprise Admin Foundation (EAF) — MVP trên dữ liệu mock

Giao diện và luồng cho mọi chức năng P0 của `docs/EAF-Specification-v1.3.md`, chạy trên **dữ liệu mock** (MSW). Không có backend và không nối API thật. Màn hình luôn có badge **MOCK DATA** và tiền tố `[MOCK]` ở tiêu đề trang.

Quy tắc làm việc: `CLAUDE.md`. Kế hoạch và nhật ký tiến độ: `Roadmap.md`. Quyết định kỹ thuật: `docs/decisions.md`. Bảng nghiệm thu và việc còn mở: `docs/handover-mvp.md`.

## Chạy

Đã chạy với Node v24.21 và pnpm 12; chưa thử phiên bản khác.

```bash
pnpm install
pnpm dev                 # phát triển, http://localhost:5173
pnpm build && pnpm preview   # bản production, http://localhost:4173
pnpm storybook           # ví dụ component, http://localhost:6006
```

Tài khoản thử (chỉ tồn tại trong mock, không phải secret thật):

| Vai trò       | Email                | Mật khẩu |
| ------------- | -------------------- | -------- |
| Administrator | admin@eaf-demo.vn    | demo     |
| Manager       | manager@eaf-demo.vn  | demo     |
| Operator      | operator@eaf-demo.vn | demo     |
| Viewer        | viewer@eaf-demo.vn   | demo     |

## Kiểm tra

| Lệnh          | Việc                                                                            |
| ------------- | ------------------------------------------------------------------------------- |
| `pnpm verify` | Toàn bộ: token, typecheck, lint, ranh giới module, unit, build, Storybook, E2E  |
| `pnpm test`   | Unit/component (Vitest)                                                         |
| `pnpm e2e`    | E2E Playwright trên Chromium và WebKit (axe, IME, bàn phím, hai cửa sổ…)        |
| `pnpm perf`   | Baseline hiệu năng lab (không phải cổng chặn), ghi vào `docs/evidence/step-19/` |

- Lần đầu: `pnpm exec playwright install chromium webkit`.
- Firefox và Edge nằm trong cấu hình nhưng tắt mặc định: `EAF_FIREFOX=1` / `EAF_EDGE=1`. Xem `docs/handover-mvp.md` (hiện chưa chạy được).
- Snapshot Storybook theo nền tảng (`*-win32.png`, `*-darwin.png`); lần chạy đầu trên máy mới tự sinh baseline.

## Công tắc mô phỏng (chỉ mock)

Thêm vào URL, giữ trong `sessionStorage`, `?mock.reset=1` để xóa:

| Tham số                                   | Tác dụng                                               |
| ----------------------------------------- | ------------------------------------------------------ |
| `mock.latency=800`                        | Mỗi request trễ 800ms                                  |
| `mock.error=503&mock.errorOn=read\|write` | Request trả mã lỗi                                     |
| `mock.unknown=1&mock.timeoutMs=800`       | Mutation commit nhưng không phản hồi (unknown outcome) |
| `mock.fault=overview.users`               | Ném lỗi render ở một khối (kiểm cô lập lỗi)            |

Hết phiên và thu hồi quyền phía "server" mock: xóa `localStorage['eaf.mock.session']`, hoặc đặt `localStorage['eaf.mock.revoked']` = `["users.create"]`.

## Cấu trúc

```text
src/app/            composition root: router, bootstrap, manifest module
src/foundation/     design-system, platform (auth, api, i18n, registry), ui, enterprise (grid, form), shell, templates
src/modules/        overview, users, products, settings — thêm module chỉ bằng manifest
src/mocks/          fixtures và handlers MSW (màn hình không import trực tiếp)
tests/e2e/          Playwright;  tests/perf/  đo hiệu năng
docs/               spec, design system, decisions, evidence theo bước
```
