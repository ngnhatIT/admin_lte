// Bước 29: DG-17, AC-32 xuất CSV trang hiện tại (UTF-8 BOM, watermark mock, cột đang hiển thị).
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { signedInAs, waitForShell } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('Administrator xuất CSV: BOM và watermark [MOCK]', async ({ page }) => {
  await signedInAs(page, 'admin');
  await page.goto('/users');
  await waitForShell(page);
  const btn = page.getByRole('button', { name: 'Xuất CSV (trang này)' });
  await expect(btn).toBeEnabled();
  const [dl] = await Promise.all([page.waitForEvent('download'), btn.click()]);
  expect(dl.suggestedFilename()).toBe('users.csv');
  const raw = readFileSync((await dl.path())!);
  expect([...raw.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const lines = raw.toString('utf8').slice(1).split('\r\n');
  expect(lines[0]).toBe('MOCK DATA — không dùng cho nghiệp vụ'); // U7: đúng câu UX-15;
  expect(lines.length).toBeGreaterThan(5);
});

test('Viewer không thấy nút xuất', async ({ page }) => {
  await signedInAs(page, 'viewer');
  await page.goto('/users');
  await waitForShell(page);
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByRole('button', { name: /Xuất CSV/ })).toHaveCount(0);
});
