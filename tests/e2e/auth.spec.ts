import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signOut } from './helpers';

const ACCOUNTS = [
  { role: 'administrator', email: 'admin@eaf-demo.vn', name: 'Quản trị viên' },
  { role: 'manager', email: 'manager@eaf-demo.vn', name: 'Trần Quản Lý' },
  { role: 'operator', email: 'operator@eaf-demo.vn', name: '山田 太郎' },
  { role: 'viewer', email: 'viewer@eaf-demo.vn', name: 'Lê Chỉ Xem' },
];

const fill = async (page: Page, email: string, password: string) => {
  await page.getByLabel(/Email/).fill(email);
  await page.getByLabel(/Mật khẩu/).fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
};

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('trang đăng nhập: nhãn MOCK, axe 0 serious/critical, không gọi API protected', async ({
  page,
}) => {
  const apiCalls: string[] = [];
  page.on('request', (r) => r.url().includes('/api/') && apiCalls.push(new URL(r.url()).pathname));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
  await expect(page.getByText('MOCK DATA')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  // PC-02: trước khi có session chỉ được hỏi trạng thái session
  expect(apiCalls).toEqual(['/api/auth/session']);
});

for (const a of ACCOUNTS) {
  test(`đăng nhập và đăng xuất bằng ${a.role}`, async ({ page }) => {
    await page.goto('/');
    await fill(page, a.email, 'demo');
    await expect(page.getByRole('banner')).toBeVisible();
    // Khối người dùng ở sidebar (V2) là link tới hồ sơ mang đủ tên.
    await expect(page.getByRole('link', { name: a.name, exact: true })).toBeVisible();
    await page.reload(); // session còn sau khi tải lại
    await expect(page.getByRole('banner')).toBeVisible();
    await signOut(page);
    await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
    await expect(page.getByRole('banner')).toHaveCount(0);
    await page.reload(); // đăng xuất thật: không còn session
    await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
  });
}

test('sai thông tin → thông báo chung, không lộ email hay mật khẩu sai', async ({ page }) => {
  await page.goto('/');
  await fill(page, 'admin@eaf-demo.vn', 'sai');
  const wrongPass = await page.getByRole('alert').innerText();
  await page.getByLabel(/Email/).fill('nguoi.la@eaf-demo.vn');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.getByRole('alert')).toHaveText(wrongPass);
  expect(wrongPass).toBe('Email hoặc mật khẩu không đúng.');
});

test('lỗi hệ thống khi đăng nhập hiện mã tham chiếu', async ({ page }) => {
  await page.goto('/?mock.error=503&mock.errorOn=write');
  await fill(page, 'admin@eaf-demo.vn', 'demo');
  await expect(page.getByRole('alert')).toContainText('lỗi hệ thống');
  await expect(page.getByRole('alert')).toContainText('Mã tham chiếu');
});

test('deep link được giữ sau khi đăng nhập', async ({ page }) => {
  await page.goto('/khong-ton-tai');
  await fill(page, 'viewer@eaf-demo.vn', 'demo');
  await expect(page).toHaveURL(/\/khong-ton-tai$/);
  await expect(page.getByRole('banner')).toBeVisible();
});
