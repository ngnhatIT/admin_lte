// Trang chi tiết Users và Products: dải số liệu, nhóm thông tin, danh sách liên quan, 404, quyền, axe.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signedInAs, waitForShell } from './helpers';

async function go(page: Page, path: string, role: 'admin' | 'viewer' = 'admin') {
  await signedInAs(page, role);
  await page.goto(path);
  await waitForShell(page);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('Sản phẩm: mở từ danh sách, thấy dải số liệu, mô tả và sản phẩm cùng nhóm', async ({
  page,
}) => {
  await go(page, '/products?q=00012345');
  await page.getByRole('link', { name: 'Bàn phím mẫu 001' }).click();
  await expect(page).toHaveURL(/\/products\/p1$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Bàn phím mẫu 001' })).toBeVisible();
  await expect(page.locator('[data-record-code]')).toHaveText('00012345'); // SKU giữ số 0 đầu
  const fact = (label: string) =>
    page
      .locator('dl > div', { has: page.locator('dt', { hasText: new RegExp(`^${label}$`) }) })
      .locator('dd');
  await expect(fact('Đơn giá')).toHaveText('128.450');
  await expect(fact('Tồn kho')).toHaveText('0');
  await expect(fact('Nhóm')).toHaveText('Phần mềm');
  await expect(page.getByRole('heading', { name: 'Mô tả' })).toBeVisible();
  const related = page.getByRole('heading', { name: /^Cùng nhóm/ });
  await expect(related).toBeVisible();
  await page.getByRole('link', { name: /^Xem tất cả \d+ sản phẩm$/ }).click();
  await expect(page).toHaveURL(/\/products\?f\.category=software/);
});

test('Sản phẩm: tồn kho null hiện "Không theo dõi"; id không tồn tại báo không tìm thấy', async ({
  page,
}) => {
  await go(page, '/products/p6'); // n % 6 === 0 → stock null
  await expect(page.getByText('Không theo dõi')).toBeVisible();
  await page.goto('/products/p99999');
  await expect(page.getByText('Không tìm thấy sản phẩm.')).toBeVisible();
});

test('Người dùng: dải số liệu và danh sách cùng vai trò dẫn tới chi tiết người khác', async ({
  page,
}) => {
  await go(page, '/users/u5');
  await expect(page.getByRole('heading', { level: 1, name: 'Vũ Hữu Khánh' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Cùng vai trò/ })).toBeVisible();
  await page.getByRole('link', { name: /^Phạm Hữu Phúc/ }).click();
  await expect(page).toHaveURL(/\/users\/u11$/);
});

test('Viewer xem được chi tiết nhưng không thấy Sửa, Nhân bản, Xóa', async ({ page }) => {
  await go(page, '/users/u5', 'viewer');
  await expect(page.getByRole('heading', { level: 1, name: 'Vũ Hữu Khánh' })).toBeVisible();
  // Mục 11: Nhân bản và Xóa của Users nằm trong menu "Thao tác khác"; Viewer không có cả menu.
  for (const name of ['Sửa', 'Nhân bản', 'Xóa', 'Thao tác khác']) {
    await expect(page.getByRole('link', { name, exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0);
  }
});

for (const [name, path] of [
  ['người dùng', '/users/u5'],
  ['sản phẩm', '/products/p1'],
] as const) {
  for (const [vp, size] of [
    ['desktop', { width: 1440, height: 900 }],
    ['mobile', { width: 390, height: 844 }],
  ] as const) {
    for (const scheme of ['light', 'dark'] as const) {
      test(`chi tiết ${name} ${vp} ${scheme}: axe, console, không tràn ngang`, async ({ page }) => {
        const errors: string[] = [];
        page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize(size);
        await go(page, path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.getByRole('heading', { name: /^Cùng/ })).toBeVisible();
        const r = await new AxeBuilder({ page }).analyze();
        expect(
          r.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? '')),
        ).toEqual([]);
        expect(errors).toEqual([]);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        ).toBe(true);
      });
    }
  }
}
