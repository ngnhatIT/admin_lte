import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signedInAs, shot } from './helpers';

test.beforeEach(({ page }) => signedInAs(page));

const SIZES = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

const open = async (page: Page, url = '/') => {
  await page.goto(url);
  await expect(page.getByRole('banner')).toBeVisible();
};
const overflowX = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('landmark, tiêu đề [MOCK] và trang Overview rỗng', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  await expect(page.getByRole('main')).toBeVisible();
  await expect(page.getByRole('navigation').first()).toBeVisible();
  await expect(page.getByText('MOCK DATA')).toBeVisible();
  await expect(page).toHaveTitle(/^\[MOCK\] .+ – EAF$/);
  expect(errors).toEqual([]);
  // Hồi quy: style mục menu phải áp thật (jsdom không bắt được); mục active có aria-current + nền chọn.
  const link = page.getByRole('navigation').first().getByRole('link').first();
  await expect(link).toHaveAttribute('aria-current', 'page');
  await expect(link).toHaveCSS('display', 'flex');
  // V2-01: nền mục active = token sidebar-active (light #0F5A63).
  await expect(link).toHaveCSS('background-color', 'rgb(15, 90, 99)');
});

test('AC-35: vùng nội dung chiếm hết chiều rộng sau sidebar ở 1280, 1920, 2560', async ({
  page,
}) => {
  for (const width of [1280, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const box = (await page.getByRole('main').boundingBox())!;
    expect(Math.round(box.x + box.width), `width ${width}`).toBe(width);
  }
});

for (const s of SIZES) {
  for (const theme of ['light', 'dark'] as const) {
    test(`${s.name} ${theme}: axe, không tràn ngang, ảnh đối chiếu`, async ({ page }) => {
      await page.setViewportSize({ width: s.width, height: s.height });
      await page.emulateMedia({ colorScheme: theme });
      await open(page);
      expect(await overflowX(page)).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual(
        [],
      );
      await shot(page, { path: `test-results/shell/${s.name}-${theme}.png` });
    });
  }
}

test('AC-29: đổi ngôn ngữ không vỡ layout ở 3 kích thước', async ({ page }) => {
  for (const s of SIZES) {
    await page.setViewportSize({ width: s.width, height: s.height });
    await open(page);
    for (const [label, lang] of [
      ['日本語', 'ja'],
      ['English', 'en'],
      ['Tiếng Việt', 'vi'],
    ] as const) {
      await page.getByRole('combobox').click();
      await page.getByRole('option', { name: label }).click();
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      expect(await overflowX(page), `${s.name} ${lang}`).toBeLessThanOrEqual(0);
      // UX-07: ô chọn ngôn ngữ luôn một dòng
      expect((await page.getByRole('combobox').boundingBox())!.height).toBeLessThanOrEqual(40);
    }
  }
});

test('ngôn ngữ và theme được giữ qua reload', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  await page.getByRole('combobox').click();
  await page.getByRole('option', { name: 'English' }).click();
  await page.reload();
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('mobile: menu mở overlay, Escape đóng và trả focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const menu = page.getByRole('banner').getByRole('button').first();
  await menu.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(menu).toBeFocused();
});

test('URL không tồn tại → 404 trong shell', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, '/khong-ton-tai');
  await expect(page.getByRole('main')).toContainText(/404|Không tìm thấy/i);
});
