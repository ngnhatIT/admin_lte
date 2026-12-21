// Bước 38: Đơn mua hàng theo quy tắc PO-R01…R12 (docs/superpowers/plans/2026-12-20-eaf-v2-step-38.md).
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
const save = (page: Page) => page.getByRole('button', { name: 'Lưu nháp' }).click();

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('tạo đơn: lỗi từng dòng, gợi ý đơn giá, xem trước tổng; lưu → chi tiết có tiền; gửi duyệt; tự duyệt bị chặn', async ({
  page,
}) => {
  await go(page, '/purchase-orders');
  await expect(page.getByRole('heading', { level: 1, name: 'Đơn mua hàng' })).toBeVisible();
  await page.getByRole('link', { name: 'Thêm đơn mua hàng' }).click(); // mục 12: nút tạo đều là "Thêm …"
  await save(page);
  await expect(page.getByLabel(/^Nhà cung cấp/)).toBeFocused();
  await page.getByLabel(/^Nhà cung cấp/).fill('株式会社山田商事 東京本社');
  await page.getByLabel(/^Ngày giao dự kiến/).fill('2099-12-31');
  await page.getByLabel(/^SKU dòng 1/).fill('99999999'); // server: không tồn tại
  await page.getByLabel(/^Đơn giá dòng 1/).fill('1');
  await page.getByRole('button', { name: 'Thêm dòng' }).click();
  await expect(page.getByLabel(/^SKU dòng 2/)).toBeFocused();
  await page.getByLabel(/^SKU dòng 2/).fill('00000014');
  await page.getByLabel(/^Số lượng dòng 2/).click(); // blur SKU → gợi ý đơn giá từ sản phẩm
  await expect(page.getByLabel(/^Đơn giá dòng 2/)).not.toHaveValue('');
  await page.getByLabel(/^Đơn giá dòng 2/).fill('10.005');
  await page.getByLabel(/^Số lượng dòng 2/).fill('3');
  await save(page);
  await expect(page.getByText('Không tìm thấy sản phẩm có SKU này.').first()).toBeVisible(); // ô lỗi + tóm tắt lỗi
  await axeClean(page);
  await shot(page, {
    path: 'docs/evidence/step-38/po-create-error-desktop-light.png',
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Xóa dòng 1' }).click();
  // 10.005 × 3 = 30.015 → 30,02; thuế 10% 3,00; tổng 33,02 (PO-R10)
  await expect(page.getByText(/33,02/)).toBeVisible();
  await save(page);
  await expect(page).toHaveURL(/\/purchase-orders\/po\d+$/);
  await expect(page.getByText('Đã tạo đơn mua hàng (nháp).', { exact: true })).toBeVisible();
  const lines = page.getByRole('table', { name: 'Dòng hàng' });
  await expect(lines.getByRole('row', { name: /Tổng cộng.*33,02/ })).toBeVisible();
  await axeClean(page);
  await shot(page, { path: 'docs/evidence/step-38/po-detail-desktop-light.png', fullPage: true });

  await page.getByRole('button', { name: 'Gửi duyệt' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Gửi duyệt' }).click();
  await expect(page.getByText('Đã gửi duyệt.', { exact: true })).toBeVisible();
  // Câu này đổi ở Đợt 4 (1cd76c6) khi quy tắc mở rộng sang người sửa và người gửi duyệt.
  await expect(
    page.getByText('Bạn đã lập, sửa hoặc gửi duyệt đơn này nên không thể tự duyệt hoặc từ chối.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Duyệt', exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Sửa' })).toHaveCount(0);
});

test('duyệt: Admin duyệt đơn do Manager lập → Đã duyệt, chỉ đọc, nhật ký có Duyệt', async ({
  page,
}) => {
  await go(page, '/purchase-orders/po1');
  await page.getByRole('button', { name: 'Duyệt', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Duyệt' }).click();
  await expect(page.getByText('Đã duyệt đơn.', { exact: true })).toBeVisible();
  await expect(page.getByText('Đã duyệt', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hủy đơn' })).toHaveCount(0);
  await expect(page.getByText(/Duyệt · Đơn mua hàng PO-000001/)).toBeVisible();
});

test('từ chối bắt buộc lý do (bàn phím); Manager vượt hạn mức chỉ từ chối được', async ({
  page,
}) => {
  await go(page, '/purchase-orders/po3', 'manager');
  await expect(page.getByText(/vượt hạn mức duyệt của bạn \(10\.000,00\s*US\$\)/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Duyệt', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Từ chối' }).click();
  const dialog = page.getByRole('dialog', { name: 'Từ chối đơn PO-000003' });
  await dialog.getByRole('button', { name: 'Từ chối đơn' }).click();
  await expect(dialog.getByText('Vui lòng nhập lý do từ chối.')).toBeVisible();
  await dialog.getByLabel(/^Lý do từ chối/).fill('Vượt ngân sách quý.');
  await dialog.getByRole('button', { name: 'Từ chối đơn' }).click();
  await expect(page.getByText('Đã từ chối đơn.', { exact: true })).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: 'Vượt ngân sách quý.' })).toBeVisible();
  await axeClean(page);
  await shot(page, { path: 'docs/evidence/step-38/po-rejected-desktop-light.png', fullPage: true });
});

test('danh sách: lọc trạng thái, cột tổng tiền; dòng trỏ sản phẩm đã xóa; tìm kiếm toàn cục ra đơn', async ({
  page,
}) => {
  await go(page, '/purchase-orders?f.status=submitted');
  await expect(page.getByRole('row').filter({ hasText: 'PO-000001' })).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'Nháp' })).toHaveCount(0);
  await go(page, '/purchase-orders/po7');
  await expect(page.getByText('Sản phẩm không còn tồn tại')).toBeVisible();
  await go(page, '/search?q=PO-000007');
  // Sidebar cũng có link PO-000007 (mục xem gần đây) nên chỉ tìm trong vùng nội dung.
  await expect(page.getByRole('main').getByRole('link', { name: 'PO-000007' })).toBeVisible();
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
  await expect(page.getByRole('heading', { level: 1, name: 'Thêm đơn mua hàng' })).toBeVisible();
});

test('mobile 390px: form và chi tiết đơn không tràn ngang', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['/purchase-orders/new', '/purchase-orders/po2']) {
    await go(page, path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
  }
});
