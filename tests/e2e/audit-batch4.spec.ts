// Đợt 4 báo cáo rà soát: U3, S2, S6, R4, R5. Viết trước, chưa chạy (CLAUDE.md §6).
import { expect, test, type Page } from '@playwright/test';
import { ACCOUNT, waitForShell } from './helpers';

async function open(page: Page, path: string, account: keyof typeof ACCOUNT = 'admin') {
  await page.addInitScript((id) => localStorage.setItem('eaf.mock.session', id), ACCOUNT[account]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(path);
  await waitForShell(page);
}

test('U3: chưa rõ kết quả thì các ô nhập bị khóa (UX-05b)', async ({ page }) => {
  await open(page, '/users/new?mock.unknown=1&mock.timeoutMs=800');
  await page.getByLabel(/^Mã/).fill('0000777791');
  await page.getByLabel(/^Họ tên/).fill('Khóa ô khi unknown');
  await page.getByLabel(/^Email/).fill('unknown-lock@eaf-demo.vn');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Chưa xác định được kết quả')).toBeVisible({ timeout: 8000 });
  await expect(page.getByLabel(/^Họ tên/)).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Kiểm tra lại' })).toBeEnabled();
});

test('U3: tạo Đơn mua hàng chưa rõ kết quả có "Kiểm tra lại", không tạo đơn thứ hai', async ({
  page,
}) => {
  await open(page, '/purchase-orders/new?mock.unknown=1&mock.timeoutMs=800');
  await page.getByLabel(/^Nhà cung cấp/).fill('NCC kiểm tra lại');
  await page.getByLabel('SKU dòng 1').fill('00000014');
  await page.getByLabel('Số lượng dòng 1').fill('2');
  await page.getByLabel('Đơn giá dòng 1').fill('10');
  const posts: string[] = [];
  page.on('request', (r) => r.method() === 'POST' && posts.push(r.url()));
  await page.getByRole('button', { name: 'Lưu nháp' }).click();
  await expect(page.getByText('Chưa xác định được kết quả')).toBeVisible({ timeout: 8000 });
  await page.getByRole('button', { name: 'Kiểm tra lại' }).click();
  await expect(page).toHaveURL(/\/purchase-orders\/po\d+$/);
  expect(posts.length).toBe(1);
});

test('S2: Ctrl+K không mở bảng lệnh khi hộp thoại đang mở', async ({ page }) => {
  await open(page, '/users/u3/edit');
  await page.getByLabel(/^Họ tên/).fill('Nháp S2');
  await page
    .getByRole('button', { name: /Đóng tab/ })
    .first()
    .click();
  const d = page.getByRole('alertdialog');
  await expect(d).toBeVisible();
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('combobox', { name: 'Đi tới trang' })).toHaveCount(0);
});

test('S6: quay lại tab cũ thì khôi phục vị trí cuộn, tab mới về đầu trang', async ({ page }) => {
  await open(page, '/users');
  const main = page.locator('#main');
  await page.setViewportSize({ width: 1440, height: 400 });
  await main.evaluate((el) => (el.scrollTop = 150));
  await page.locator('nav a[href="/products"]').first().click();
  await expect.poll(() => main.evaluate((el) => el.scrollTop)).toBe(0);
  await page.locator('nav a[href="/users"]').first().click();
  await expect.poll(() => main.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
});

test('R4: Operator không thấy mục Cài đặt trong menu người dùng', async ({ page }) => {
  await open(page, '/users', 'operator');
  await page.getByRole('banner').getByRole('button', { name: '山田 太郎' }).click();
  await expect(page.getByRole('menuitem', { name: 'Hồ sơ' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Cài đặt' })).toHaveCount(0);
});
