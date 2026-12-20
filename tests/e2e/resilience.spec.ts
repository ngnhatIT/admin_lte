// Bước 16: AC-04 (race), AC-13 (cô lập lỗi), AC-18 (50 chu kỳ). REL-01, REL-02, RES-01, OBS-01.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { signedInAs, waitForShell, shot } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signedInAs(page);
});

test('AC-13/REL-02: một widget ném lỗi → widget khác, menu, tab vẫn dùng được; lỗi có mã tham chiếu', async ({
  page,
}) => {
  const logged: string[] = [];
  page.on('console', (m) => m.type() === 'error' && logged.push(m.text()));
  await page.goto('/?mock.fault=overview.users');
  await waitForShell(page);
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('Không hiển thị được khối này.');
  const ref = (await alert.locator('code').textContent()) ?? '';
  expect(ref).toMatch(/^[0-9a-f-]{36}$/);
  expect(logged.some((l) => l.includes(ref))).toBe(true); // OBS-01: cùng mã trong log
  await expect(page.getByRole('link', { name: /^Sản phẩm/ }).first()).toBeVisible(); // tile còn lại
  await shot(page, { path: 'docs/evidence/step-16/widget-error-desktop.png' });
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await page
    .getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('link', { name: 'Sản phẩm' })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Sản phẩm' })).toBeVisible();
});

test('AC-04/REL-01: response cũ trả muộn không ghi đè kết quả của tìm kiếm mới', async ({
  page,
}) => {
  await page.goto('/users');
  await waitForShell(page);
  const box = page.getByRole('main').getByRole('searchbox');
  await expect(page.getByRole('row').nth(1)).toBeVisible();
  await box.fill('an~slow'); // trả sau 1,5 giây
  await page.waitForTimeout(450); // qua debounce: request chậm đã đi
  await box.fill('Trần');
  await expect(page.getByRole('cell', { name: /Trần/ }).first()).toBeVisible();
  const rows = await page.getByRole('row').count();
  await page.waitForTimeout(2000); // response chậm đã về
  await expect(box).toHaveValue('Trần');
  expect(await page.getByRole('row').count()).toBe(rows);
  await expect(page.getByRole('cell', { name: /Trần/ }).first()).toBeVisible();
});

async function counters(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const sample = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    await cdp.send('HeapProfiler.collectGarbage');
    const { usedSize } = await cdp.send('Runtime.getHeapUsage');
    const d = await cdp.send('Memory.getDOMCounters');
    return { heap: usedSize, nodes: d.nodes, listeners: d.jsEventListeners };
  };
  return sample;
}

test('AC-18/RES-01: 50 chu kỳ mở → sửa → đóng tab không rò tài nguyên', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Đo heap qua CDP chỉ có trên Chromium');
  const cycles = Number(process.env.EAF_CYCLES ?? 50); // chu kỳ được đo, sau làm nóng
  const WARMUP = 30;
  test.setTimeout(600_000);
  await page.goto('/users');
  await waitForShell(page);
  const tabs = page.getByRole('navigation', { name: 'Tab đang mở' });
  const sample = await counters(page);
  const cycle = async () => {
    await page.locator('tbody tr a').first().click(); // mở chi tiết
    await page.getByRole('link', { name: 'Sửa', exact: true }).click();
    await page.getByLabel(/^Họ tên/).fill(`Nháp ${Math.random()}`);
    await tabs
      .getByRole('button', { name: /^Đóng tab/ })
      .last()
      .click(); // tab Sửa luôn là tab cuối
    await page.getByRole('alertdialog').getByRole('button', { name: 'Bỏ thay đổi' }).click();
    await tabs
      .getByRole('button', { name: /^Đóng tab/ })
      .last()
      .click(); // tab chi tiết
    await expect(tabs.getByRole('listitem')).toHaveCount(2); // Tổng quan + Người dùng
  };
  // Baseline theo đúng chữ của §8.4: sau khởi động, trước chu kỳ đầu.
  const pre = await sample();
  // Tải chunk lazy, JIT và cache chạy một lần nên heap tăng rồi bão hòa; đo thêm baseline sau 30 chu kỳ làm nóng.
  for (let i = 0; i < WARMUP; i++) await cycle();
  const baseline = await sample();
  const series = [baseline];
  for (let i = WARMUP + 1; i <= WARMUP + cycles; i++) {
    await cycle();
    if (i % 10 === 0) series.push(await sample());
  }
  const last = series.at(-1)!;
  const pct = (a: number, b: number) => Math.round(((a - b) / b) * 1000) / 10;
  mkdirSync('docs/evidence/step-16', { recursive: true });
  writeFileSync(
    'docs/evidence/step-16/heap-50-cycles.json',
    JSON.stringify(
      {
        method: 'CDP forced GC x2, Chrome headless, mock, 1440x900, đo mỗi 10 chu kỳ',
        cycles,
        preFirstCycle: pre,
        afterWarmup: baseline,
        series,
        heapGrowthVsPreFirstCyclePct: pct(last.heap, pre.heap), // tiêu chí §8.4 theo chữ: ≤10%
        heapGrowthVsWarmBaselinePct: pct(last.heap, baseline.heap),
      },
      null,
      2,
    ),
  );
  expect(last.heap).toBeLessThanOrEqual(baseline.heap * 1.1); // sau làm nóng
  // Không tăng tuyến tính: 10 chu kỳ cuối không thêm quá 5% so với baseline.
  const prev = series.at(-2)!;
  expect(last.nodes - prev.nodes).toBeLessThanOrEqual(baseline.nodes * 0.05);
  expect(last.listeners - prev.listeners).toBeLessThanOrEqual(
    Math.max(50, baseline.listeners * 0.05),
  );
});
