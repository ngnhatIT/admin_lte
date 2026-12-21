// Đợt 2 báo cáo rà soát: P0-4, P0-5, P0-7, S1, S4, U1. Viết trước, chưa chạy (CLAUDE.md §6).
import { expect, test, type Page } from '@playwright/test';
import { ACCOUNT, signOut, waitForShell } from './helpers';

async function open(page: Page, path: string, fakeClock = false) {
  await page.addInitScript((id) => localStorage.setItem('eaf.mock.session', id), ACCOUNT.admin);
  if (fakeClock) await page.clock.install();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(path);
  await waitForShell(page);
}
const nameField = (p: Page) => p.getByLabel(/^Họ tên/);

test('P0-5: quyền đổi không dựng lại shell, draft đang sửa còn nguyên', async ({ page }) => {
  await open(page, '/users/u3/edit', true);
  await page.getByRole('banner').evaluate((el) => el.setAttribute('data-keep', '1'));
  await nameField(page).fill('Draft giữ khi đổi quyền');
  await expect(page.locator('a[href="/products"]').first()).toBeVisible();
  await page.evaluate(() => localStorage.setItem('eaf.mock.revoked', '["products.read"]'));
  await page.clock.fastForward('16:00');
  await expect(page.locator('nav a[href="/products"]')).toHaveCount(0);
  await expect(nameField(page)).toHaveValue('Draft giữ khi đổi quyền');
  await expect(page.getByRole('banner')).toHaveAttribute('data-keep', '1');
});

test('S4: đăng xuất khi còn form dirty → hỏi; Tiếp tục ở lại, Bỏ thay đổi mới đăng xuất', async ({
  page,
}) => {
  await open(page, '/users/u3/edit');
  await nameField(page).fill('Nháp');
  await signOut(page);
  const d = page.getByRole('alertdialog', { name: 'Đăng xuất sẽ mất thay đổi chưa lưu' });
  await expect(d).toBeVisible();
  await d.getByRole('button', { name: 'Tiếp tục chỉnh sửa' }).click();
  await expect(nameField(page)).toHaveValue('Nháp');
  await signOut(page);
  await d.getByRole('button', { name: 'Bỏ thay đổi và đăng xuất' }).click();
  await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
});

test('S1: Back khi dirty → "Lưu và đóng": hộp thoại không mở lại trong lúc đang lưu', async ({
  page,
}) => {
  await open(page, '/users/u3?mock.latency=1000');
  await page.getByRole('link', { name: 'Sửa', exact: true }).click();
  await nameField(page).fill('Lưu qua Back');
  await page.goBack();
  const g = page.getByRole('alertdialog', { name: 'Bạn có thay đổi chưa lưu' });
  await g.getByRole('button', { name: 'Lưu và đóng' }).click();
  await page.waitForTimeout(400);
  await expect(g).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Lưu qua Back' })).toBeVisible({
    timeout: 8000,
  });
});

test('P0-4: khóa người dùng chưa rõ kết quả → khóa Khóa/Xóa; Kiểm tra lại chỉ đọc', async ({
  page,
}) => {
  const patches: string[] = [];
  page.on('request', (r) => r.method() !== 'GET' && patches.push(r.url()));
  await open(page, '/users/u30?mock.unknown=1&mock.timeoutMs=800');
  await page.getByRole('button', { name: 'Khóa', exact: true }).click();
  await page.getByRole('button', { name: 'Khóa người dùng', exact: true }).click();
  await expect(page.getByText('Chưa xác định được kết quả')).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole('button', { name: 'Khóa', exact: true })).toBeDisabled();
  // Mục 11: Xóa nằm trong menu "Thao tác khác"; đang chưa rõ kết quả thì mục Xóa bị khóa.
  await page.getByRole('button', { name: 'Thao tác khác' }).click();
  await expect(page.getByRole('menuitem', { name: 'Xóa', exact: true })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Kiểm tra lại' }).click();
  await expect(page.getByText('Đã khóa người dùng.', { exact: true })).toBeVisible();
  expect(patches.length).toBe(1);
});

test('U1: Products sửa đồng thời → 412, hiện khối xung đột, không ghi đè im lặng', async ({
  page,
}) => {
  await open(page, '/products/p5/edit');
  const name = page.getByLabel(/^Tên sản phẩm/);
  await expect(name).toBeVisible();
  // MSW có DB riêng cho mỗi page nên giả lập "người khác" bằng PATCH ngay trong page này (version 1 → 2).
  const status = await page.evaluate(async () => {
    const r = await fetch('/api/products/p5', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'If-Match': '1' },
      body: JSON.stringify({ name: 'Bản của B' }),
    });
    return r.status;
  });
  expect(status).toBe(200);
  await name.fill('Bản của A');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByText('Bản ghi đã được người khác thay đổi').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lấy bản mới nhất' })).toBeVisible();
  await expect(name).toHaveValue('Bản của A');
  await page.getByRole('button', { name: 'Lấy bản mới nhất' }).click();
  await expect(name).toHaveValue('Bản của B');
});
