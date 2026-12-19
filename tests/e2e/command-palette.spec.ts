// Bước 28: §2.2.4 (P1) Ctrl/Cmd+K đi tới trang theo quyền, `?` mở bảng phím tắt.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { signedInAs, waitForShell } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('Ctrl+K: lọc, Enter đi tới trang; Viewer không thấy trang không có quyền', async ({
  page,
}) => {
  await signedInAs(page, 'viewer');
  await page.goto('/');
  await waitForShell(page);
  await page.keyboard.press('Control+k');
  const box = page.getByRole('combobox', { name: 'Đi tới trang' });
  await expect(box).toBeFocused();
  expect(
    (await new AxeBuilder({ page }).analyze()).violations.filter((v) =>
      ['serious', 'critical'].includes(v.impact ?? ''),
    ),
  ).toEqual([]);
  await box.fill('nhat ky');
  await expect(page.getByRole('option')).toHaveCount(0);
  await box.fill('nguoi');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/users/);
  await expect(box).toBeHidden();
});

test('`?` mở bảng phím tắt, Escape đóng', async ({ page }) => {
  await signedInAs(page, 'admin');
  await page.goto('/');
  await waitForShell(page);
  await page.keyboard.press('?');
  await expect(page.getByRole('heading', { name: 'Phím tắt' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Phím tắt' })).toBeHidden();
});
