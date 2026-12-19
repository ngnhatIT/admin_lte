// Bước 19: AC-31 / UX-08 — skeleton chỉ hiện sau 300ms và giữ tối thiểu 500ms.
import { expect, test, type Page } from '@playwright/test';
import { signedInAs, waitForShell } from './helpers';

/** Ghi lại các khoảng thời gian skeleton hiện trong trang (đo bằng performance.now trong trang). */
async function trackSkeleton(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __sk: { on: number; off?: number }[] };
    w.__sk = [];
    const check = () => {
      const present = !!document.querySelector('[data-testid=skeleton]');
      const last = w.__sk.at(-1);
      if (present && (!last || last.off !== undefined)) w.__sk.push({ on: performance.now() });
      else if (!present && last && last.off === undefined) last.off = performance.now();
    };
    new MutationObserver(check).observe(document, { childList: true, subtree: true });
  });
}
const spans = (page: Page) =>
  page.evaluate(() => (window as unknown as { __sk: { on: number; off?: number }[] }).__sk);

for (const [latency, expectSkeleton] of [
  [200, false],
  [800, true],
] as const) {
  test(`AC-31: request mất ${latency}ms → ${expectSkeleton ? 'skeleton hiện ≥500ms, không nhấp nháy' : 'không hiện skeleton'}`, async ({
    page,
  }) => {
    await signedInAs(page);
    await trackSkeleton(page);
    await page.goto(`/users?mock.latency=${latency}`);
    await waitForShell(page);
    await expect(page.getByRole('row').nth(1)).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(700); // đủ cho bước giữ tối thiểu 500ms
    const s = await spans(page);
    if (!expectSkeleton) {
      expect(s).toEqual([]);
    } else {
      expect(s.length).toBe(1); // một lần hiện, không nhấp nháy
      const [first] = s;
      expect(first!.off! - first!.on).toBeGreaterThanOrEqual(500);
    }
  });
}
