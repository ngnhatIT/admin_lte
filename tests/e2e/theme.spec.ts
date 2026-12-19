import { expect, test } from '@playwright/test';
import { tabKey } from './helpers';

const bg = (page: import('@playwright/test').Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test('system theo hệ điều hành và đổi không reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page.evaluate(() => ((window as unknown as { __marker: number }).__marker = 1));
  expect(await bg(page)).toBe('rgb(244, 242, 236)');

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => bg(page)).toBe('rgb(20, 20, 18)');
  expect(await page.evaluate(() => (window as unknown as { __marker?: number }).__marker)).toBe(1);
});

test('focus ring 2px offset 2px màu focus', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page.evaluate(() => {
    const b = document.createElement('button');
    b.textContent = 'x';
    document.body.append(b);
  });
  await page.keyboard.press(tabKey(page));
  const s = await page.evaluate(() => {
    const c = getComputedStyle(document.activeElement!);
    return [c.outlineWidth, c.outlineOffset, c.outlineColor];
  });
  expect(s).toEqual(['2px', '2px', 'rgb(15, 90, 99)']);
});
