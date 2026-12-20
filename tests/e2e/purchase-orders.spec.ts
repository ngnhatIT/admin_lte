// Bước 38 (phần Nháp): Đơn mua hàng master-detail, chưa thành tiền (chờ D-09).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { shot, signedInAs, waitForShell } from './helpers';

async function go(page: Page, path: string, role: 'admin' | 'manager' | 'operator' = 'admin') {
  await signedInAs(page, role);
  await page.goto(path);
  await waitForShell(page);
}
const axeClean = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
};

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('tạo đơn nháp: lỗi từng dòng, thêm/xóa dòng, lưu → chi tiết có bảng dòng hàng; sửa được', async ({
  page,
}) => {
  await go(page, '/purchase-orders');
  await expect(page.getByRole('heading', { level: 1, name: 'Đơn mua hàng' })).toBeVisible();
  await page.getByRole('link', { name: 'Tạo đơn mua hàng' }).click();
  await page.getByRole('button', { name: 'Lưu nháp' }).click();
  await expect(page.getByLabel(/^Nhà cung cấp/)).toBeFocused();
  await page.getByLabel(/^Nhà cung cấp/).fill('株式会社山田商事 東京本社');
  await page.getByLabel(/^SKU dòng 1/).fill('99999999'); // server: không tồn tại
  await page.getByRole('button', { name: 'Thêm dòng' }).click();
  await expect(page.getByLabel(/^SKU dòng 2/)).toBeFocused();
  await page.getByLabel(/^SKU dòng 2/).fill('00000014');
  await page.getByLabel(/^Số lượng dòng 2/).fill('5');
  await page.getByRole('button', { name: 'Lưu nháp' }).click();
  await expect(page.getByText('Không tìm thấy sản phẩm có SKU này.')).toBeVisible();
  await axeClean(page);
  await shot(page, {
    path: 'docs/evidence/step-38/po-create-error-desktop-light.png',
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Xóa dòng 1' }).click();
  await page.getByRole('button', { name: 'Lưu nháp' }).click();
  await expect(page).toHaveURL(/\/purchase-orders\/po\d+$/);
  await expect(page.getByText('Đã tạo đơn mua hàng (nháp).')).toBeVisible();
  const lines = page.getByRole('table', { name: 'Dòng hàng' });
  await expect(lines.getByRole('row')).toHaveCount(2); // tiêu đề + 1 dòng
  await expect(lines).toContainText('00000014');
  await axeClean(page);
  await shot(page, { path: 'docs/evidence/step-38/po-detail-desktop-light.png', fullPage: true });
  await page.getByRole('link', { name: 'Sửa' }).click();
  await page.getByLabel(/^Số lượng dòng 1/).fill('8');
  await page.getByRole('button', { name: 'Lưu nháp' }).click();
  await expect(page.getByText('Đã lưu thay đổi.')).toBeVisible();
  await expect(lines.getByRole('cell', { name: '8', exact: true })).toBeVisible();
});

test('chi tiết: dòng trỏ sản phẩm đã xóa hiện nhãn thay vì trống; tìm kiếm toàn cục ra đơn', async ({
  page,
}) => {
  await go(page, '/purchase-orders/po7');
  await expect(page.getByText('Sản phẩm không còn tồn tại')).toBeVisible();
  await go(page, '/search?q=PO-000007');
  await expect(page.getByRole('link', { name: 'PO-000007' })).toBeVisible();
});

test('Operator không có menu và bị chặn; Manager tạo được', async ({ page }) => {
  await go(page, '/purchase-orders', 'operator');
  await expect(
    page
      .getByRole('navigation', { name: 'Điều hướng chính' })
      .getByRole('link', { name: 'Đơn mua hàng' }),
  ).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Đơn mua hàng' })).toHaveCount(0);
  await go(page, '/purchase-orders/new', 'manager');
  await expect(page.getByRole('heading', { level: 1, name: 'Tạo đơn mua hàng' })).toBeVisible();
});

test('mobile 390px: form đơn không tràn ngang', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await go(page, '/purchase-orders/new');
  await expect(page.getByLabel(/^SKU dòng 1/)).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
});
