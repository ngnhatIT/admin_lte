// Bước 35: hộp đăng nhập, Quên mật khẩu (mock), trang 500 và bảo trì. axe ở 3 kích thước × 2 theme.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { shot } from './helpers';

const SIZES = [
  ['desktop', { width: 1440, height: 900 }],
  ['tablet', { width: 1024, height: 768 }],
  ['mobile', { width: 390, height: 844 }],
] as const;

async function clean(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
}

test('quên mật khẩu: từ đăng nhập, cùng thông báo cho email có và không có tài khoản (PC-08)', async ({
  page,
}) => {
  const calls: string[] = [];
  page.on('request', (r) => r.url().includes('/api/') && calls.push(new URL(r.url()).pathname));
  await page.goto('/');
  await page.getByRole('link', { name: 'Quên mật khẩu?' }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Quên mật khẩu' })).toBeVisible();
  for (const email of ['admin@eaf-demo.vn', 'khong-ton-tai@eaf-demo.vn']) {
    await page.goto('/forgot-password');
    await page.getByLabel(/Email/).fill(email);
    await page.getByRole('button', { name: 'Gửi hướng dẫn' }).click();
    await expect(page.getByText(/Nếu email tồn tại trong hệ thống/)).toBeVisible();
  }
  await page.getByRole('link', { name: 'Quay lại đăng nhập' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Đăng nhập' })).toBeVisible();
  // Không gọi API protected khi chưa đăng nhập (PC-02).
  expect(calls.filter((c) => !c.startsWith('/api/auth/'))).toEqual([]);
});

for (const [size, vp] of SIZES) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`trang công khai ${size} ${scheme}: đăng nhập, quên mật khẩu, 500, bảo trì — axe, không tràn`, async ({
      page,
    }) => {
      await page.setViewportSize(vp);
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      const pages = [
        ['login', '/', 'Đăng nhập'],
        ['forgot', '/forgot-password', 'Quên mật khẩu'],
        ['500', '/?mock.error=500&mock.errorOn=read', 'Không thể khởi động ứng dụng'],
        ['maintenance', '/?mock.error=503&mock.errorOn=read', 'Hệ thống đang bảo trì'],
      ] as const;
      for (const [name, url, heading] of pages) {
        await page.goto(url);
        await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
        await clean(page);
        await shot(page, { path: `docs/evidence/step-35/${name}-${size}-${scheme}.png` });
      }
    });
  }
}
