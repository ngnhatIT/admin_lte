// Bước 19: baseline hiệu năng theo §8.4. LAB trên máy dev, KHÔNG phải thiết bị chốt D-05.
// Chạy: pnpm build && pnpm perf  → docs/evidence/step-19/perf-baseline.json
import { test, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const RUNS = Number(process.env.EAF_PERF_RUNS ?? 100); // §8.4: ≥100 lần mỗi kịch bản
const THROTTLES = [1, 4] as const; // 1 = không giới hạn CPU; 4 = gần máy Core i5 8GB (ước lượng, chưa hiệu chuẩn)

const pct = (a: number[], p: number) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)] ?? NaN;
};
const stats = (a: number[]) => ({
  n: a.length,
  min: round(Math.min(...a)),
  median: round(pct(a, 50)),
  p95: round(pct(a, 95)),
  max: round(Math.max(...a)),
});
const round = (n: number) => Math.round(n * 10) / 10;

async function prepare(page: Page, rate: number) {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.addInitScript(() => localStorage.setItem('eaf.mock.session', 'a1'));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
}

/** Cold load: ngữ cảnh mới (cache trống) mỗi lần. */
async function coldLoads(browser: import('@playwright/test').Browser, rate: number) {
  const lcp: number[] = [];
  const cls: number[] = [];
  const tbt: number[] = [];
  const longest: number[] = [];
  let jsFiles: string[] = [];
  for (let i = 0; i < RUNS; i++) {
    const ctx = await browser.newContext({ baseURL: 'http://localhost:4173' });
    const page = await ctx.newPage();
    await prepare(page, rate);
    await page.addInitScript(() => {
      const w = window as unknown as Record<string, number[] | number>;
      w.__lcp = 0;
      w.__cls = 0;
      w.__lt = [];
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) w.__lcp = e.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[])
          if (!e.hadRecentInput) w.__cls = (w.__cls as number) + e.value;
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) (w.__lt as number[]).push(e.duration);
      }).observe({ type: 'longtask', buffered: true });
    });
    await page.goto('/users');
    await page.getByRole('row').nth(1).waitFor();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const w = window as unknown as Record<string, number | number[]>;
      return {
        lcp: w.__lcp as number,
        cls: w.__cls as number,
        lt: w.__lt as number[],
        js: performance
          .getEntriesByType('resource')
          .map((e) => new URL(e.name).pathname)
          .filter((p) => p.endsWith('.js')),
      };
    });
    lcp.push(r.lcp);
    cls.push(r.cls);
    tbt.push(r.lt.reduce((s, d) => s + Math.max(0, d - 50), 0));
    longest.push(Math.max(0, ...r.lt));
    jsFiles = r.js;
    await ctx.close();
  }
  // JS khởi tạo (entry + chunk của route đầu) gzip, tính từ dist; trừ chunk MSW (chỉ có ở mock, không vào production).
  const real = jsFiles.filter((f) => !/\/browser-/.test(f));
  const gz = (f: string) => gzipSync(readFileSync(`dist${f}`)).length;
  return {
    lcpMs: stats(lcp),
    cls: stats(cls),
    totalBlockingTimeMs: stats(tbt),
    longestTaskMs: stats(longest),
    initialJsGzipKiB: round(real.reduce((s, f) => s + gz(f), 0) / 1024),
    initialJsGzipKiBIncludingMsw: round(jsFiles.reduce((s, f) => s + gz(f), 0) / 1024),
    jsFiles: jsFiles.length,
  };
}

const probe = () => `
  window.__lt = []; window.__ev = [];
  new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push(e.duration); }).observe({ type: 'longtask', buffered: true });
  new PerformanceObserver(l => { for (const e of l.getEntries()) window.__ev.push(e.duration); }).observe({ type: 'event', durationThreshold: 16, buffered: true });
`;

test('baseline hiệu năng lab', async ({ browser }) => {
  const out: Record<string, unknown> = {
    method: {
      env: `${process.platform}/${process.arch}, Chromium headless, production build (vite preview), 1920×1080, mock API (MSW) không trễ mạng`,
      note: 'LAB trên máy dev, chưa phải thiết bị chốt D-05 (Windows 11, 8GB, Core i5). CPU throttle 4× chỉ là ước lượng thô. Network/backend không được đo.',
      runsPerScenario: RUNS,
      statistic: 'median, p95 trên ≥100 lần chạy mỗi kịch bản',
    },
  };
  for (const rate of THROTTLES) {
    const res: Record<string, unknown> = {};
    res.coldLoadUsers = await coldLoads(browser, rate);

    const ctx = await browser.newContext({ baseURL: 'http://localhost:4173' });
    const page = await ctx.newPage();
    await prepare(page, rate);
    await page.addInitScript(probe());

    // Gõ vào form: từ keydown đến sau khung hình kế tiếp.
    await page.goto('/users/u3/edit');
    const name = page.getByLabel(/^Họ tên/);
    await name.waitFor();
    await name.focus();
    await page.evaluate(() => {
      const w = window as unknown as { __typing: number[] };
      w.__typing = [];
      addEventListener(
        'keydown',
        (e) => {
          const t0 = e.timeStamp;
          requestAnimationFrame(() => setTimeout(() => w.__typing.push(performance.now() - t0), 0));
        },
        true,
      );
    });
    for (let i = 0; i < RUNS * 2; i++) await page.keyboard.type('a');
    await page.waitForTimeout(300);
    res.typingInForm = stats(
      await page.evaluate(() => (window as unknown as { __typing: number[] }).__typing),
    );

    // Grid 100 dòng: nhấn Trang sau / Trang trước, đo đến khi dòng đầu đổi và đã vẽ.
    await page.goto('/users?size=100');
    await page.getByRole('row').nth(100).waitFor();
    const grid = await page.evaluate(async (runs) => {
      const times: number[] = [];
      const first = () => document.querySelector('tbody tr td:nth-child(2)')?.textContent ?? '';
      for (let i = 0; i < runs; i++) {
        const btn = document.querySelector<HTMLButtonElement>(
          `button[aria-label="${i % 2 === 0 ? 'Trang sau' : 'Trang trước'}"]`,
        )!;
        const before = first();
        const t0 = performance.now();
        btn.click();
        await new Promise<void>((res) => {
          const tick = () =>
            first() !== before && document.querySelectorAll('tbody tr').length >= 100
              ? requestAnimationFrame(() => setTimeout(res, 0))
              : requestAnimationFrame(tick);
          tick();
        });
        times.push(performance.now() - t0);
      }
      return times;
    }, RUNS);
    res.gridPage100Rows = stats(grid);

    // Tương tác cục bộ: chọn/bỏ chọn hàng (không qua mạng).
    const local = await page.evaluate(async (runs) => {
      const times: number[] = [];
      const box = document.querySelectorAll<HTMLInputElement>('tbody [role=checkbox]');
      for (let i = 0; i < runs; i++) {
        const c = box[i % box.length]!;
        const t0 = performance.now();
        c.click();
        await new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0)));
        times.push(performance.now() - t0);
      }
      return times;
    }, RUNS);
    res.localInteraction = stats(local);

    const d = await page.evaluate(() => {
      const w = window as unknown as { __lt: number[]; __ev: number[] };
      return { lt: w.__lt, ev: w.__ev };
    });
    res.longTasksDuringInteractions = {
      count: d.lt.length,
      over200ms: d.lt.filter((x) => x > 200).length,
      maxMs: round(Math.max(0, ...d.lt)),
    };
    res.inpProxyEventTimingMs = {
      events: d.ev.length,
      p98: round(pct(d.ev.length ? d.ev : [0], 98)),
      max: round(Math.max(0, ...d.ev)),
    };
    await ctx.close();
    out[`cpuThrottle${rate}x`] = res;
  }
  mkdirSync('docs/evidence/step-19', { recursive: true });
  writeFileSync('docs/evidence/step-19/perf-baseline.json', JSON.stringify(out, null, 2));
});
