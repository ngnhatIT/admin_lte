// DG-14: thao tác hàng loạt ở Sản phẩm và Đơn mua hàng (xác nhận phạm vi, kết quả từng bản ghi, quyền).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signedInAs, waitForShell } from './helpers';

const rowChecks = (page: Page) => page.getByRole('checkbox', { name: /^Chọn hàng/ });

async function open(page: Page, path: string, role: 'admin' | 'manager' | 'viewer' = 'admin') {
  await signedInAs(page, role);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(path);
  await waitForShell(page);
  // Chờ có dòng dữ liệu (dòng "Hiển thị 0–0" xuất hiện trước khi dữ liệu về).
  await expect(page.getByText(/^Hiển thị [1-9]/)).toBeVisible();
}

test('Sản phẩm: ngừng bán hàng loạt, hủy thì giữ lựa chọn, xong thì danh sách tải lại', async ({
  page,
}) => {
  await open(page, '/products?f.status=active');
  await rowChecks(page).nth(0).click();
  await rowChecks(page).nth(1).click();
  await page.getByRole('button', { name: 'Ngừng bán', exact: true }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Ngừng bán 2 sản phẩm?' });
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await dialog.getByRole('button', { name: 'Hủy' }).click();
  await expect(page.getByText('Đã chọn 2')).toBeVisible();
  await page.getByRole('button', { name: 'Ngừng bán', exact: true }).click();
  await page.getByRole('button', { name: 'Ngừng bán 2 sản phẩm' }).click();
  await expect(page.getByText('Đã ngừng bán 2 sản phẩm.')).toBeVisible();
  await expect(page.getByText(/Đã chọn/)).toHaveCount(0);
});

test('Sản phẩm: xóa hàng loạt cần gõ XÓA; Viewer không có ô chọn', async ({ page }) => {
  await open(page, '/products');
  const before = await page.getByText(/^Hiển thị/).innerText();
  await rowChecks(page).nth(0).click();
  await page.getByRole('button', { name: 'Xóa', exact: true }).click();
  const confirm = page.getByRole('button', { name: 'Xóa 1 sản phẩm' });
  await expect(confirm).toBeDisabled();
  await page.getByLabel('Nhập "XÓA" để xác nhận').fill('XÓA');
  await confirm.click();
  await expect(page.getByText('Đã xóa 1 sản phẩm.')).toBeVisible();
  await expect(page.getByText(/^Hiển thị/)).not.toHaveText(before);
  await open(page, '/products', 'viewer');
  await expect(rowChecks(page)).toHaveCount(0);
});

test('Đơn mua hàng: duyệt hàng loạt báo từng đơn bị chặn vì tự duyệt (PO-R05)', async ({
  page,
}) => {
  await open(page, '/purchase-orders?f.status=submitted');
  await page.getByRole('checkbox', { name: 'Chọn tất cả hàng của trang này' }).click();
  await page.getByRole('button', { name: 'Duyệt', exact: true }).click();
  await page.getByRole('button', { name: /^Duyệt \d+ đơn$/ }).click();
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('không thực hiện được');
  await expect(alert).toContainText('Bạn đã lập, sửa hoặc gửi duyệt đơn này');
  await expect(page.getByText(/Đã chọn/)).toHaveCount(0);
});

test('Đơn mua hàng: gửi duyệt hàng loạt kiểm từng đơn theo PO-R03', async ({ page }) => {
  await open(page, '/purchase-orders?f.status=draft');
  await page.getByRole('checkbox', { name: 'Chọn tất cả hàng của trang này' }).click();
  await page.getByRole('button', { name: 'Gửi duyệt', exact: true }).click();
  await page.getByRole('button', { name: /^Gửi duyệt \d+ đơn$/ }).click();
  // Fixture: 4 đơn nháp (po5, po10, po15, po20) đều chưa có ngày giao dự kiến.
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('0 thành công, 4 không thực hiện được');
  await expect(alert).toContainText('Thiếu ngày giao dự kiến');
  await expect(page.getByText('Hiển thị 1–4 trên 4')).toBeVisible(); // không đơn nào đổi trạng thái
});
