// Bước 30: DG-08, AC-22 chế độ xem đã lưu (filter + cột), giữ qua tải lại, bỏ ID cột không còn tồn tại.
import { expect, test } from '@playwright/test';
import { signedInAs, waitForShell } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('lưu filter, đổi filter, áp lại chế độ xem, còn sau khi tải lại, xóa được', async ({
  page,
}) => {
  await signedInAs(page, 'admin');
  await page.goto('/users');
  await waitForShell(page);
  await page.getByRole('combobox', { name: 'Trạng thái' }).click();
  await page.getByRole('option', { name: 'Đã khóa' }).click();
  await page.getByRole('button', { name: 'Chế độ xem' }).click();
  await page.getByLabel('Tên chế độ xem').fill('Tài khoản khóa');
  await page.getByRole('button', { name: 'Lưu cấu hình hiện tại' }).click();

  await page.getByRole('combobox', { name: 'Trạng thái' }).click();
  await page.getByRole('option', { name: 'Tất cả' }).click();
  await expect(page.getByRole('combobox', { name: 'Trạng thái' })).toContainText('Tất cả');

  await page.reload();
  await waitForShell(page);
  await page.getByRole('button', { name: 'Chế độ xem' }).click();
  await page.getByRole('button', { name: 'Tài khoản khóa', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Trạng thái' })).toContainText('Đã khóa');

  await page.getByRole('button', { name: 'Chế độ xem' }).click();
  await page.getByRole('button', { name: 'Xóa chế độ xem Tài khoản khóa' }).click();
  // P2: xóa phải xác nhận (đổi test cũ vì hành vi đổi).
  await page
    .getByRole('alertdialog', { name: 'Xóa chế độ xem Tài khoản khóa?' })
    .getByRole('button', { name: 'Xóa chế độ xem', exact: true })
    .click();
  if (!(await page.getByText('Chưa có chế độ xem nào được lưu.').isVisible()))
    await page.getByRole('button', { name: 'Chế độ xem' }).click();
  await expect(page.getByText('Chưa có chế độ xem nào được lưu.')).toBeVisible();
});

test('P2: lưu trùng tên hỏi trước khi ghi đè', async ({ page }) => {
  await signedInAs(page, 'admin');
  await page.goto('/users');
  await waitForShell(page);
  await page.getByRole('button', { name: 'Chế độ xem' }).click();
  await page.getByLabel('Tên chế độ xem').fill('Trùng');
  await page.getByRole('button', { name: 'Lưu cấu hình hiện tại' }).click();
  await page.getByLabel('Tên chế độ xem').fill('Trùng');
  await page.getByRole('button', { name: 'Lưu cấu hình hiện tại' }).click();
  await expect(page.getByRole('alertdialog', { name: 'Ghi đè chế độ xem Trùng?' })).toBeVisible();
});

test('AC-22: view tham chiếu cột/filter đã bị gỡ vẫn áp được phần hợp lệ', async ({ page }) => {
  await signedInAs(page, 'admin');
  await page.addInitScript(() =>
    localStorage.setItem(
      'eaf.grid.a1.users.views', // P2: key theo userId (admin = a1)
      JSON.stringify({
        v: 1,
        views: [
          {
            name: 'Cũ',
            hidden: ['cot-da-xoa'],
            filters: { status: 'locked', gone: 'x' },
            sort: [{ id: 'gone', desc: true }],
          },
        ],
      }),
    ),
  );
  await page.goto('/users');
  await waitForShell(page);
  await page.getByRole('button', { name: 'Chế độ xem' }).click();
  await page.getByRole('button', { name: 'Cũ', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Trạng thái' })).toContainText('Đã khóa');
  await expect(page.getByRole('table')).toBeVisible();
});
