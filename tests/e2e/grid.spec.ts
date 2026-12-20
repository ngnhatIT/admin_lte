// Bước 08: AC-03, AC-04 (race ở unit test), AC-05, AC-15 (phần search), AC-35 trên story DataGrid (1.204 bản ghi).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

test.use({ baseURL: 'http://localhost:6006' });
const URL = '/iframe.html?id=foundation-enterprise-datagrid--default&viewMode=story';

async function open(page: Page) {
  await page.goto(URL);
  await expect(page.getByRole('cell', { name: '0000021813' })).toBeVisible();
}
const calls = (page: Page) =>
  page.evaluate(() => (window as unknown as { __gridCalls: unknown[] }).__gridCalls.length);

test('AC-35: grid chiếm hết chiều rộng (trừ padding 24px) ở 1280, 1920, 2560', async ({ page }) => {
  for (const width of [1280, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    // Khung ngoài của grid là thẻ <section> (landmark nằm ở vùng cuộn bên trong, nằm trong padding của thẻ).
    const box = await page
      .getByRole('region', { name: 'Danh sách khách hàng' })
      .first()
      .locator('xpath=ancestor::section[1]')
      .boundingBox();
    expect(box?.x).toBe(24);
    expect(box?.width).toBe(width - 48);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  }
});

test('AC-03/DG-10: sort + phân trang trên toàn dataset; mã giữ số 0 đầu, decimal chính xác', async ({
  page,
}) => {
  await open(page);
  await expect(page.getByRole('cell', { name: '128.450' })).toBeVisible();
  await expect(page.getByText('Hiển thị 1–25 trên 1204')).toBeVisible();
  await page.getByRole('columnheader', { name: 'Mã' }).getByRole('button').click();
  await page.getByRole('columnheader', { name: 'Mã' }).getByRole('button').click(); // giảm dần
  await expect(page.getByRole('cell', { name: '0000001204' })).toBeVisible();
  await page.getByRole('button', { name: 'Trang cuối' }).click();
  await expect(page.getByText('Trang 49 / 49')).toBeVisible();
  await expect(page.getByText('Hiển thị 1201–1204 trên 1204')).toBeVisible();
  await expect(page.getByRole('cell', { name: '0000000002', exact: true })).toBeVisible();
});

test('AC-05: chọn ở trang 1 và 2, đếm đúng, đổi filter thì selection bị xóa', async ({ page }) => {
  await open(page);
  await page
    .getByRole('checkbox', { name: /^Chọn hàng/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'Trang sau' }).click();
  await expect(page.getByText('Hiển thị 26–50 trên 1204')).toBeVisible();
  await page.getByRole('checkbox', { name: 'Chọn tất cả hàng của trang này' }).click();
  await expect(page.getByText('Đã chọn 26')).toBeVisible();
  await page.getByRole('button', { name: 'Trang trước' }).click();
  await expect(page.getByText('Đã chọn 26')).toBeVisible();
  await page.getByRole('combobox', { name: 'Loại' }).click();
  await page.getByRole('option', { name: 'Premium' }).click();
  await expect(page.getByText('Hiển thị 1–25 trên 402')).toBeVisible();
  await expect(page.getByText(/Đã chọn/)).toHaveCount(0);
});

test('AC-15/DG-04: IME đang composition thì không gửi search; kết thúc composition mới gửi', async ({
  page,
}) => {
  await open(page);
  const input = page.getByRole('searchbox');
  await input.focus();
  const before = await calls(page);
  await input.dispatchEvent('compositionstart');
  await input.fill('山田');
  await page.waitForTimeout(700); // > debounce 300ms
  expect(await calls(page)).toBe(before);
  await input.dispatchEvent('compositionend');
  await expect(page.getByRole('cell', { name: /^山田 太郎/ })).toBeVisible();
  await expect(page.getByText('Hiển thị 1–1 trên 1')).toBeVisible();
});

test('đổi cột hiển thị lưu preference và vẫn giữ sau reload (DG-08)', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('columnheader', { name: 'Ghi chú' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Cột hiển thị' }).click();
  await expect(page.getByRole('checkbox', { name: 'Mã' })).toBeDisabled();
  await page.getByRole('checkbox', { name: 'Ghi chú' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('columnheader', { name: 'Ghi chú' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('columnheader', { name: 'Ghi chú' })).toBeVisible();
});

test('axe: 0 vi phạm serious/critical ở trạng thái có dữ liệu và có selection', async ({
  page,
}) => {
  await open(page);
  await page
    .getByRole('checkbox', { name: /^Chọn hàng/ })
    .first()
    .click();
  const { violations } = await new AxeBuilder({ page })
    .disableRules(['region', 'page-has-heading-one'])
    .analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
});
