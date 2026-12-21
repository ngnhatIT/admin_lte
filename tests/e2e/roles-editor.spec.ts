// Bước 31: trình soạn vai trò (RBAC): tạo, sửa, gán cho người dùng, xóa bị chặn khi còn người dùng, quyền truy cập.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signedInAs, waitForShell } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});
async function open(page: Page, path: string, role: 'admin' | 'manager' | 'viewer' = 'admin') {
  await signedInAs(page, role);
  await page.goto(path);
  await waitForShell(page);
}

/** Vào chi tiết vai trò tự tạo bằng menu và ma trận (không tải lại trang). */
async function openRole(page: Page) {
  await page
    .getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('link', { name: 'Vai trò và quyền' })
    .click();
  await page.getByRole('main').getByRole('link', { name: 'Kế toán kho' }).click();
}

/** Điều hướng phía client: tải lại trang sẽ làm mất dữ liệu mock (MSW chạy trong bộ nhớ). */
const go = (page: Page, path: string) =>
  page.evaluate((p) => {
    history.pushState({}, '', p);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);

test('tạo vai trò: quyền khác Xem kéo theo Xem; thiếu quyền và trùng tên báo lỗi ở field', async ({
  page,
}) => {
  await open(page, '/roles/new');
  await page.getByLabel(/^Tên vai trò/).fill('Quản lý quản trị');
  // 'overview.read' có sẵn nên đã hợp lệ; bỏ hết quyền để thấy lỗi (không bấm Lưu trước, sẽ tạo thật)
  await page.getByRole('checkbox', { name: 'Tổng quan' }).click();
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'ít nhất một quyền' }).first(),
  ).toBeVisible();

  const products = page.getByRole('group', { name: 'Sản phẩm' });
  await products.getByRole('checkbox', { name: 'Sửa' }).click();
  await expect(products.getByRole('checkbox', { name: 'Xem' })).toBeChecked();
  await products.getByRole('checkbox', { name: 'Xem' }).click(); // bỏ Xem → bỏ cả nhóm
  await expect(products.getByRole('checkbox', { name: 'Sửa' })).not.toBeChecked();

  await page.getByLabel(/^Tên vai trò/).fill('Vận hành'); // trùng tên vai trò hệ thống
  await products.getByRole('checkbox', { name: 'Sửa' }).click();
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Tên vai trò này đã tồn tại.').first()).toBeVisible();
});

test('luồng đầy đủ: tạo → ma trận → gán cho người dùng → xóa bị chặn → bỏ gán → xóa', async ({
  page,
}) => {
  await open(page, '/roles/new');
  await page.getByLabel(/^Tên vai trò/).fill('Kế toán kho');
  await page
    .getByRole('group', { name: 'Sản phẩm' })
    .getByRole('checkbox', { name: 'Sửa' })
    .click();
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Đã tạo vai trò.', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/roles\/custom-1$/);
  expect(
    (await new AxeBuilder({ page }).analyze()).violations.filter((v) =>
      ['serious', 'critical'].includes(v.impact ?? ''),
    ),
  ).toEqual([]);

  await go(page, '/roles');
  await expect(page.getByRole('main').getByRole('link', { name: 'Kế toán kho' })).toBeVisible();

  // gán cho người dùng u1
  await go(page, '/users/u1/edit');
  await page.getByRole('combobox', { name: /^Vai trò/ }).click();
  await page.getByRole('option', { name: 'Kế toán kho' }).click();
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(/\/users\/u1$/);

  // xóa bị chặn vì còn người dùng
  await openRole(page);
  await expect(page.getByText('1 người dùng đang giữ vai trò này')).toBeVisible();
  await page.getByRole('button', { name: 'Xóa vai trò' }).click();
  await page.getByLabel(/Nhập tên vai trò/).fill('Kế toán kho');
  await page.getByRole('button', { name: 'Xóa vai trò' }).last().click();
  await expect(page.getByText('Chưa xóa được vai trò')).toBeVisible();

  // bỏ gán rồi xóa
  await go(page, '/users/u1/edit');
  await page.getByRole('combobox', { name: /^Vai trò/ }).click();
  await page.getByRole('option', { name: 'Chỉ xem' }).click();
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(/\/users\/u1$/);
  await openRole(page);
  await page.getByRole('button', { name: 'Xóa vai trò' }).click();
  await page.getByLabel(/Nhập tên vai trò/).fill('Kế toán kho');
  await page.getByRole('button', { name: 'Xóa vai trò' }).last().click();
  await expect(page).toHaveURL(/\/roles$/);
  await expect(page.getByRole('main').getByRole('link', { name: 'Kế toán kho' })).toHaveCount(0);
});

test('vai trò hệ thống chỉ xem; Manager không có /roles', async ({ page }) => {
  await open(page, '/roles/administrator');
  await expect(page.getByText('Vai trò hệ thống luôn tồn tại')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lưu' })).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Xem' }).first()).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Xóa vai trò' })).toHaveCount(0);
});

test('Manager không vào được /roles/new', async ({ page }) => {
  await open(page, '/roles/new', 'manager');
  await expect(page.getByText('Bạn không có quyền truy cập trang này.')).toBeVisible();
});
