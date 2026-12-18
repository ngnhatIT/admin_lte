import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('trang trắng mở được, Console 0 lỗi, axe 0 serious/critical', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('main')).toBeAttached();
  const { violations } = await new AxeBuilder({ page }).analyze();
  // CLAUDE.md §6: cổng là 0 vi phạm serious/critical
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  expect(errors).toEqual([]);
});
