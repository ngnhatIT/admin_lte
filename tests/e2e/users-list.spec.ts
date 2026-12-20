// Bước 09: màn Users — danh sách. AC-06 (cột mã), DG-10, DG-14, UX-05, AC-02 phần UI (Viewer).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signedInAs, waitForShell, shot } from './helpers';

const rowChecks = (page: Page) => page.getByRole('checkbox', { name: /^Chọn hàng/ });

async function open(page: Page, role: 'admin' | 'viewer' | 'manager' = 'admin', qs = '') {
  await signedInAs(page, role);
  await page.goto(`/users${qs}`);
  await waitForShell(page);
  await expect(page.getByRole('cell', { name: '0000021813' })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('AC-06/DG-10: mã giữ số 0 đầu, decimal chính xác, null hiển thị —; có badge MOCK', async ({
  page,
}) => {
  await open(page);
  await expect(page.getByRole('cell', { name: '128.450' })).toBeVisible();
  await expect(page.getByText('Hiển thị 1–25 trên 1204')).toBeVisible();
  await expect(page.getByText('MOCK DATA')).toBeVisible();
  await expect(page).toHaveTitle(/^\[MOCK\] /);
  await expect(page.getByRole('heading', { level: 1, name: 'Người dùng' })).toBeVisible();
});

test('AC-02 (UI): Viewer không thấy nút tạo và không có thao tác khóa/xóa', async ({ page }) => {
  await open(page, 'viewer');
  await expect(page.getByRole('link', { name: 'Thêm người dùng' })).toHaveCount(0);
  await rowChecks(page).first().click();
  await expect(page.getByText('Đã chọn 1')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Khóa', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Xóa', exact: true })).toHaveCount(0);
});

test('Manager khóa được nhưng không xóa được (quyền theo resource.action)', async ({ page }) => {
  await open(page, 'manager');
  await rowChecks(page).first().click();
  await expect(page.getByRole('button', { name: 'Khóa', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Xóa', exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Thêm người dùng' })).toHaveCount(0);
});

test('DG-14: khóa hàng loạt xác nhận phạm vi, báo kết quả từng bản ghi (partial)', async ({
  page,
}) => {
  await open(page);
  await rowChecks(page).nth(0).click(); // đang hoạt động
  await rowChecks(page).nth(3).click(); // Đỗ Mạnh Tuấn: đã khóa
  await page.getByRole('button', { name: 'Khóa', exact: true }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Khóa 2 người dùng?' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Hủy' }).click();
  await expect(page.getByText('Đã chọn 2')).toBeVisible(); // hủy thì giữ nguyên
  await page.getByRole('button', { name: 'Khóa', exact: true }).click();
  await page.getByRole('button', { name: 'Khóa 2 người dùng' }).click();
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('1 thành công, 1 không thực hiện được');
  await expect(alert).toContainText('Đã bị khóa trước đó');
  await expect(page.getByText(/Đã chọn/)).toHaveCount(0);
  await expect(page.getByRole('row').nth(1).getByText('Đã khóa')).toBeVisible(); // danh sách đã tải lại
});

test('xóa hàng loạt cần gõ XÓA; xong thì tổng giảm và danh sách tải lại', async ({ page }) => {
  await open(page);
  await rowChecks(page).nth(0).click();
  await page.getByRole('button', { name: 'Xóa', exact: true }).click();
  const confirm = page.getByRole('button', { name: 'Xóa 1 người dùng' });
  await expect(confirm).toBeDisabled();
  await page.getByLabel('Nhập "XÓA" để xác nhận').fill('XÓA');
  await confirm.click();
  await expect(page.getByText('Đã xóa 1 người dùng.')).toBeVisible();
  await expect(page.getByText('Hiển thị 1–25 trên 1203')).toBeVisible();
});

test('UX-05: bulk mất phản hồi sau commit → unknown outcome, không tự gửi lại', async ({
  page,
}) => {
  const posts: string[] = [];
  page.on(
    'request',
    (r) => r.method() === 'POST' && r.url().includes('/api/users/bulk') && posts.push(r.url()),
  );
  await open(page, 'admin', '?mock.unknown=1&mock.timeoutMs=800');
  await rowChecks(page).nth(0).click();
  await page.getByRole('button', { name: 'Khóa', exact: true }).click();
  await page.getByRole('button', { name: 'Khóa 1 người dùng' }).click();
  await expect(page.getByText('Chưa xác định được kết quả')).toBeVisible({ timeout: 8000 });
  await page.waitForTimeout(1500);
  expect(posts).toHaveLength(1);
});

test('lọc theo vai trò và trạng thái gọi server và cho kết quả khớp toàn query', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('combobox', { name: 'Trạng thái' }).click();
  await page.getByRole('option', { name: 'Đã khóa' }).click();
  await expect(page.getByText('Hiển thị 1–25 trên 134')).toBeVisible(); // 1204 hàng, n%9==0 + ca khó
  await expect(page.getByText('Hoạt động', { exact: true })).toHaveCount(0);
});

for (const [name, size] of [
  ['desktop', { width: 1440, height: 900 }],
  ['tablet', { width: 1024, height: 768 }],
  ['mobile', { width: 390, height: 844 }],
] as const) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`đối chiếu ${name} ${scheme}: axe 0 serious/critical, console 0 lỗi, không vỡ layout`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.setViewportSize(size);
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await open(page);
      const { violations } = await new AxeBuilder({ page })
        .disableRules(['page-has-heading-one'])
        .analyze();
      expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual(
        [],
      );
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
      expect(errors).toEqual([]);
      await shot(page, { path: `docs/evidence/step-09/users-list-${name}-${scheme}.png` });
    });
  }
}

test('V2 (bước 35): cột Họ tên có avatar chữ cái đầu, tên tiếng Nhật dài không tràn ô', async ({
  page,
}) => {
  await open(page);
  const cell = page
    .getByRole('row')
    .nth(1)
    .getByRole('cell')
    .filter({ has: page.locator('[data-avatar]') });
  await expect(cell).toHaveCount(1);
  // Avatar aria-hidden: tên truy cập của link vẫn chỉ là họ tên (không lẫn chữ cái đầu).
  const link = cell.getByRole('link');
  await expect(link).toHaveAccessibleName((await link.textContent())!.trim());
  expect(await cell.evaluate((td) => td.scrollWidth - td.clientWidth)).toBeLessThanOrEqual(1);
});
