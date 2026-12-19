# Baseline hiệu năng lab (§8.4, PERF-01)

**Đây là số đo lab trên máy dev, không phải thiết bị chốt D-05** (Windows 11, 8GB, Core i5). Máy đo: macOS arm64, Chromium headless, production build qua `vite preview`, 1920×1080, API là MSW không có trễ mạng nên **không đo network và backend**. "CPU 4×" là `Emulation.setCPUThrottlingRate`, ước lượng thô cho máy yếu, chưa hiệu chuẩn với i5.
Mỗi kịch bản chạy 100 lần (typing: 200 phím), báo median và p95. Dữ liệu thô: `perf-baseline.json`. Chạy lại: `pnpm build && pnpm perf`.

| Chỉ số (§8.4) | Mục tiêu | CPU 1× median / p95 | CPU 4× median / p95 | Nhận xét |
|---|---|---|---|---|
| LCP, cold load `/users` | ≤2.5s | 120 / 128 ms | 348 / 352 ms | Đạt rất rộng; thiếu độ trễ mạng/backend nên chưa phản ánh thực tế |
| CLS | ≤0.1 | 0 / 0 | 0 / 0 | Đạt |
| TBT / long task khi tải | PERF-01: không long task >200ms | 0 / 0 ms | 0 / 0 ms | Không có long task nào |
| Initial JS gzip | ≤300 KiB | 252 KiB | 252 KiB | Đạt; là mọi JS nạp khi mở `/users` (entry + chunk route), **không tính chunk MSW** (409,6 KiB nếu tính, chỉ có ở mock) |
| Gõ vào form (keydown → sau khung hình kế) | p95 ≤50ms | 11,2 / 36,7 ms | 18,1 / **50,6 ms** | **CPU 4×: vượt 0,6ms**; số đo gồm chờ rAF và timer của harness nên thiên cao, chưa kết luận được |
| Grid 100 dòng (Trang sau, 7 cột) | p95 ≤300ms | 33,3 / 34,9 ms | 105,8 / 126,4 ms | Đạt; grid thật có 7 cột, chưa phải 20 cột như kịch bản §8.4 |
| Tương tác cục bộ (chọn hàng) | p95 ≤100ms | 16,6 / 18,4 ms | 21,7 / 26,1 ms | Đạt; sàn 16ms là một khung hình do cách đo |
| INP | ≤200ms | không có sự kiện ≥16ms | không có sự kiện ≥16ms | Event Timing không ghi nhận sự kiện chậm; chưa phải INP thật (cần tương tác người thật) |
| Scroll 60 FPS | mục tiêu | **chưa đo** | **chưa đo** | |

## Chưa đo hoặc chưa kết luận

- Chưa đo trên thiết bị tham chiếu và với mạng 20Mbps/50ms; chưa có Chrome DevTools MCP trong phiên này (cổng §6 yêu cầu), nên không có Lighthouse và INP thật.
- Scroll FPS chưa đo; form 100/300 field và grid 1.000×30 chưa có màn để đo.
- Số đo gõ ở CPU 4× sát ngưỡng; cần đo lại trên thiết bị D-05 trước khi dùng làm gate.
