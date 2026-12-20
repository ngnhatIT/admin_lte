// Đợt 1 báo cáo rà soát (P0-1, P0-2): form Users bám quyền riêng cho đổi vai trò và khóa/mở khóa.
import { expect, test, type Page } from '@playwright/test';
import { signedInAs, waitForShell } from './helpers';

async function open(page: Page, path: string, role: 'admin' | 'manager' | 'operator') {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signedInAs(page, role);
  await page.goto(path);
  await waitForShell(page);
}
const roleBox = (page: Page) => page.getByRole('combobox', { name: /^Vai trò/ });
const statusBox = (page: Page) => page.getByRole('combobox', { name: /^Trạng thái/ });

test('Operator: ô Vai trò bị khóa và không có ô Trạng thái (thiếu users.assign-role, users.lock)', async ({
  page,
}) => {
  await open(page, '/users/u3/edit', 'operator');
  await expect(roleBox(page)).toBeDisabled();
  await expect(statusBox(page)).toHaveCount(0);
});

test('Manager: có ô Trạng thái nhưng Vai trò vẫn bị khóa', async ({ page }) => {
  await open(page, '/users/u3/edit', 'manager');
  await expect(statusBox(page)).toBeEnabled();
  await expect(roleBox(page)).toBeDisabled();
});

test('Admin: đổi được vai trò và trạng thái', async ({ page }) => {
  await open(page, '/users/u3/edit', 'admin');
  await expect(roleBox(page)).toBeEnabled();
  await expect(statusBox(page)).toBeEnabled();
});

test('Operator: trang chi tiết người dùng đang khóa không có nút Mở khóa', async ({ page }) => {
  await open(page, '/users/u4', 'operator');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mở khóa' })).toHaveCount(0);
});
