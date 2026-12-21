// Trang quản trị và hồ sơ: Hồ sơ của tôi, Vai trò và quyền, Nhật ký hoạt động, tạo/sửa Sản phẩm.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signedInAs, waitForShell } from './helpers';

type Role = 'admin' | 'manager' | 'operator' | 'viewer';
async function go(page: Page, path: string, role: Role = 'admin') {
  await signedInAs(page, role);
  await page.goto(path);
  await waitForShell(page);
}
const h1 = (page: Page, name: string) =>
  expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('Hồ sơ của tôi: mở từ tên ở chân sidebar, liệt kê quyền theo từng đối tượng', async ({
  page,
}) => {
  await go(page, '/');
  await page.getByRole('link', { name: 'Quản trị viên' }).click();
  await expect(page).toHaveURL(/\/account$/);
  await h1(page, 'Quản trị viên');
  await expect(page.getByText('admin@eaf-demo.vn').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Quyền' }).click(); // Hồ sơ v2: quyền nằm trong tab
  await expect(page.getByText('Xem, Tạo, Sửa, Xóa, Khóa')).toBeVisible(); // Người dùng
});

test('Hồ sơ của tôi: Viewer chỉ thấy quyền xem và không có nút Cài đặt giao diện', async ({
  page,
}) => {
  await go(page, '/account', 'viewer');
  await h1(page, 'Lê Chỉ Xem');
  await expect(page.getByRole('link', { name: 'Cài đặt giao diện' })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Quyền' }).click();
  await expect(page.getByText('Xem', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Xem, Tạo')).toHaveCount(0);
});

test('Vai trò và quyền: ma trận đầy đủ, đánh dấu vai trò của mình; Manager không có trong menu và bị Forbidden', async ({
  page,
}) => {
  await go(page, '/roles');
  await h1(page, 'Vai trò và quyền');
  await expect(page.getByRole('columnheader', { name: /Quản trị viên.*bạn/ })).toBeVisible();
  const row = page.getByRole('row', { name: /Người dùng · Xóa/ });
  await expect(row.getByRole('cell')).toHaveCount(4);
  await expect(row.getByRole('cell').first()).toContainText('Có'); // chỉ Quản trị viên được xóa
  await expect(row.getByRole('cell').nth(1)).toContainText('Không');
});

test('Nhật ký hoạt động: lọc theo kết quả "Bị từ chối" chỉ còn dòng bị từ chối', async ({
  page,
}) => {
  await go(page, '/audit');
  await h1(page, 'Nhật ký hoạt động');
  await expect(page.getByText(/trên 240/)).toBeVisible();
  await page.getByRole('combobox', { name: 'Kết quả' }).click();
  await page.getByRole('option', { name: 'Bị từ chối' }).click();
  const cells = page.getByRole('cell', { name: 'Bị từ chối' });
  await expect(cells.first()).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Thành công' })).toHaveCount(0);
});

for (const role of ['manager', 'operator', 'viewer'] as const) {
  test(`Quản trị: ${role} không thấy Vai trò và quyền, Nhật ký hoạt động; vào URL bị Forbidden`, async ({
    page,
  }) => {
    await go(page, '/', role);
    const nav = page.getByRole('navigation').first();
    await expect(nav.getByRole('link', { name: 'Vai trò và quyền' })).toHaveCount(0);
    await expect(nav.getByRole('link', { name: 'Nhật ký hoạt động' })).toHaveCount(0);
    for (const path of ['/roles', '/audit']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: /Vai trò|Nhật ký/ })).toHaveCount(0);
    }
  });
}

test('Sản phẩm: tạo (SKU số 0 đầu, giá decimal chuỗi) → xem → sửa; SKU trùng báo lỗi đúng field', async ({
  page,
}) => {
  await go(page, '/products');
  await page.getByRole('link', { name: 'Thêm sản phẩm' }).click();
  await expect(page).toHaveURL(/\/products\/new$/);
  // SKU của p1 đã tồn tại → lỗi từ server gắn vào field SKU
  await page.getByLabel(/^SKU/).fill('00012345');
  await page.getByLabel(/^Tên sản phẩm/).fill('Ổ cứng SSD 1TB');
  await page.getByLabel(/^Đơn giá/).fill('0.500');
  await page.getByLabel(/^Đơn vị tính/).fill('cái');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByText('SKU này đã tồn tại.').first()).toBeVisible();
  await page.getByLabel(/^SKU/).fill('00098765');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page).toHaveURL(/\/products\/p\d+$/);
  await expect(page.getByText('Đã tạo sản phẩm.', { exact: true })).toBeVisible();
  await expect(page.locator('[data-record-code]')).toHaveText('00098765');
  await expect(
    page.locator('dl > div', { has: page.locator('dt', { hasText: /^Đơn giá$/ }) }).locator('dd'),
  ).toHaveText('0.500');
  await expect(
    page.locator('dl > div', { has: page.locator('dt', { hasText: /^Tồn kho$/ }) }).locator('dd'),
  ).toHaveText('Không theo dõi');

  await page.getByRole('link', { name: 'Sửa', exact: true }).click();
  await page.getByLabel(/^Tồn kho/).fill('12');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByText('Đã lưu thay đổi.', { exact: true })).toBeVisible();
  await expect(
    page.locator('dl > div', { has: page.locator('dt', { hasText: /^Tồn kho$/ }) }).locator('dd'),
  ).toHaveText('12');
});

test('Sản phẩm: Viewer không thấy nút Thêm/Sửa; vào /products/new bị chặn', async ({ page }) => {
  await go(page, '/products', 'viewer');
  await expect(page.getByRole('link', { name: 'Thêm sản phẩm' })).toHaveCount(0);
  await page.goto('/products/p1');
  await expect(page.getByRole('heading', { level: 1, name: /Bàn phím/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sửa', exact: true })).toHaveCount(0);
  await page.goto('/products/new');
  await expect(page.getByRole('heading', { level: 1, name: 'Thêm sản phẩm' })).toHaveCount(0);
});

test('Chi tiết người dùng: khóa có xác nhận rồi mở khóa, trạng thái đổi ngay; tab hiện tên người', async ({
  page,
}) => {
  await go(page, '/users/u5');
  await expect(page.locator('a[href="/users/u5"]').first()).toHaveText('Vũ Hữu Khánh'); // nhãn tab là tên, không phải mã
  const status = page
    .locator('dl > div', { has: page.locator('dt', { hasText: /^Trạng thái$/ }) })
    .locator('dd');
  await expect(status).toHaveText('Hoạt động');
  await page.getByRole('button', { name: 'Khóa', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Khóa người dùng' }).click();
  await expect(page.getByText('Đã khóa người dùng.', { exact: true })).toBeVisible();
  await expect(status).toHaveText('Đã khóa');
  await page.getByRole('button', { name: 'Mở khóa', exact: true }).click();
  await expect(page.getByText('Đã mở khóa người dùng.', { exact: true })).toBeVisible();
  await expect(status).toHaveText('Hoạt động');
});

test('Chi tiết người dùng: Viewer không thấy Khóa/Mở khóa; Operator không có quyền khóa', async ({
  page,
}) => {
  for (const role of ['viewer', 'operator'] as const) {
    await go(page, '/users/u5', role);
    await expect(page.getByRole('heading', { level: 1, name: 'Vũ Hữu Khánh' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Khóa', exact: true })).toHaveCount(0);
  }
});

test('Nhật ký ghi lại thao tác thật: tạo sản phẩm xong thì thấy trong Nhật ký hoạt động (không tải lại trang)', async ({
  page,
}) => {
  await go(page, '/products/new');
  await page.getByLabel(/^SKU/).fill('00055501');
  await page.getByLabel(/^Tên sản phẩm/).fill('Sản phẩm kiểm nhật ký');
  await page.getByLabel(/^Đơn giá/).fill('10');
  await page.getByLabel(/^Đơn vị tính/).fill('cái');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByText('Đã tạo sản phẩm.', { exact: true })).toBeVisible();
  await page
    .getByRole('navigation')
    .first()
    .getByRole('link', { name: 'Nhật ký hoạt động' })
    .click();
  await page
    .getByRole('main')
    .getByRole('searchbox')
    .or(page.getByPlaceholder('Tìm kiếm'))
    .first()
    .fill('00055501');
  const row = page.getByRole('row', { name: /Quản trị viên.*Tạo.*Sản phẩm 00055501/ });
  await expect(row).toBeVisible();
});

test('Tổng quan: Administrator thấy "Hoạt động gần đây" có link tới nhật ký; Manager thì không', async ({
  page,
}) => {
  await go(page, '/');
  await expect(page.getByRole('heading', { name: 'Hoạt động gần đây' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Xem nhật ký' })).toHaveAttribute('href', '/audit');
  await go(page, '/', 'manager');
  await expect(page.getByRole('heading', { name: 'Tổng quan', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Hoạt động gần đây' })).toHaveCount(0);
});

test('Sản phẩm: nhân bản (FM-03) nạp dữ liệu nguồn, bỏ SKU; lưu tạo bản ghi mới; Viewer không thấy nút', async ({
  page,
}) => {
  const posts: string[] = [];
  page.on('request', (r) => r.method() === 'POST' && posts.push(r.url()));
  await go(page, '/products/p1');
  const name = await page.getByRole('heading', { level: 1 }).innerText();
  await page.getByRole('link', { name: 'Nhân bản', exact: true }).click();
  await expect(page).toHaveURL(/\/products\/new\?from=p1$/);
  await h1(page, 'Nhân bản sản phẩm');
  await expect(page.getByText('Sao chép từ sản phẩm 00012345')).toBeVisible();
  await expect(page.getByLabel(/^SKU/)).toHaveValue('');
  await expect(page.getByLabel(/^Tên sản phẩm/)).toHaveValue(name);
  await expect(page.getByLabel(/^Đơn giá/)).toHaveValue('128.450');
  await expect(page.getByLabel(/^Tồn kho/)).toHaveValue('0');
  await page.getByLabel(/^SKU/).fill('00077777');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page.getByText('Đã tạo sản phẩm.', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/products\/p\d+$/);
  expect(page.url()).not.toMatch(/\/products\/p1$/);
  // Tab nguồn (p1) được KeepAlive giữ ẩn trong DOM nên chỉ lấy mã đang hiện.
  await expect(page.locator('[data-record-code]:visible')).toHaveText('00077777');
  await h1(page, name);
  expect(posts.filter((u) => u.endsWith('/api/products'))).toHaveLength(1);
  await go(page, '/products/p1', 'viewer');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Nhân bản', exact: true })).toHaveCount(0);
});

test('Chi tiết sản phẩm: xóa phải gõ đúng SKU, xóa xong về danh sách và có trong nhật ký; Manager không thấy nút Xóa', async ({
  page,
}) => {
  await go(page, '/products/p1');
  const sku = await page.locator('[data-record-code]').innerText();
  await page.getByRole('button', { name: 'Xóa', exact: true }).click();
  const dialog = page.getByRole('alertdialog');
  const confirm = dialog.getByRole('button', { name: 'Xóa sản phẩm' });
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel(/Nhập SKU/).fill(sku);
  await confirm.click();
  await expect(page).toHaveURL(/\/products$/);
  // Không tải lại trang: mock nằm trong bộ nhớ nên reload sẽ khôi phục dữ liệu gốc.
  await page
    .getByRole('navigation')
    .first()
    .getByRole('link', { name: 'Nhật ký hoạt động' })
    .click();
  await page
    .getByRole('main')
    .getByRole('searchbox')
    .or(page.getByPlaceholder('Tìm kiếm'))
    .first()
    .fill(sku);
  await expect(page.getByRole('row', { name: new RegExp(`Xóa.*Sản phẩm ${sku}`) })).toBeVisible();
  await go(page, '/products/p2', 'manager');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Xóa', exact: true })).toHaveCount(0);
});

for (const [name, path] of [
  ['hồ sơ', '/account'],
  ['tổng quan', '/'],
  ['vai trò và quyền', '/roles'],
  ['nhật ký', '/audit'],
  ['thêm sản phẩm', '/products/new'],
  ['sửa sản phẩm', '/products/p1/edit'],
] as const) {
  for (const [vp, size] of [
    ['desktop', { width: 1440, height: 900 }],
    ['mobile', { width: 390, height: 844 }],
  ] as const) {
    for (const scheme of ['light', 'dark'] as const) {
      test(`${name} ${vp} ${scheme}: axe, console, không tràn ngang`, async ({ page }) => {
        const errors: string[] = [];
        page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize(size);
        await go(page, path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await page.waitForLoadState('networkidle');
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

test('Nhật ký hoạt động: lọc theo khoảng ngày, cả hai đầu, giữ trên URL (PC-31)', async ({
  page,
}) => {
  await go(page, '/audit');
  await expect(page.getByText(/trên 240/)).toBeVisible();
  // Fixture: sự kiện cách nhau 37 phút, lùi từ 09:00 ngày 19/12/2026 (+07:00) → 14 sự kiện ngày 19, 39 sự kiện ngày 18.
  await page.getByLabel('Từ ngày').fill('2026-12-19');
  await page.getByLabel('Đến ngày').fill('2026-12-19');
  await expect(page.getByText('Hiển thị 1–14 trên 14')).toBeVisible();
  await expect(page).toHaveURL(/f\.from=2026-12-19/);
  await page.getByLabel('Từ ngày').fill('2026-12-18');
  await expect(page.getByText('Hiển thị 1–25 trên 53')).toBeVisible();
  await page.reload();
  await waitForShell(page);
  await expect(page.getByLabel('Từ ngày')).toHaveValue('2026-12-18');
  await expect(page.getByText('Hiển thị 1–25 trên 53')).toBeVisible();
  await page.getByLabel('Từ ngày').fill('2026-12-20'); // từ > đến
  await expect(page.getByText('Không có kết quả phù hợp với bộ lọc.')).toBeVisible();
});
