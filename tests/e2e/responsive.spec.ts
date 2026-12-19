// Bước 18: §2.1, COMP-01, UX-07. Luồng cơ bản trên mobile (đăng nhập → danh sách → chi tiết) và không tràn ngang ở 3 breakpoint.
import { expect, test, type Page } from '@playwright/test';
import { shot, signedInAs, waitForShell } from './helpers';

const SIZES = { desktop: [1440, 900], tablet: [1024, 768], mobile: [390, 844] } as const;
const noHScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

for (const scheme of ['light', 'dark'] as const) {
  test(`mobile (${scheme}): đăng nhập → mở menu → danh sách → chi tiết, không tràn ngang`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByLabel(/Email/).fill('viewer@eaf-demo.vn');
    await page.getByLabel(/Mật khẩu/).fill('demo');
    await expect(await noHScroll(page)).toBe(true);
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await waitForShell(page);
    await page.getByRole('button', { name: 'Mở menu điều hướng' }).click();
    await page
      .getByRole('dialog')
      .getByRole('link', { name: /Người dùng/ })
      .click();
    await expect(page.getByRole('row').nth(1)).toBeVisible();
    expect(await noHScroll(page)).toBe(true);
    await shot(page, { path: `docs/evidence/step-18/users-list-mobile-${scheme}.png` });
    await page.locator('tbody tr a').first().click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await noHScroll(page)).toBe(true);
    await shot(page, { path: `docs/evidence/step-18/users-detail-mobile-${scheme}.png` });
  });
}

for (const [size, [width, height]] of Object.entries(SIZES)) {
  test(`không tràn ngang ở ${size} (${width}×${height}) trên mọi màn chính`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await signedInAs(page);
    for (const path of ['/', '/users', '/users/u3', '/users/new', '/products', '/settings']) {
      await page.goto(path);
      await waitForShell(page);
      await page.waitForLoadState('networkidle');
      expect(await noHScroll(page), path).toBe(true);
    }
  });
}
