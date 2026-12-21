// Bước 12: Products, Settings, Overview. AC-17 (module thêm bằng manifest), SCALE-01.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signedInAs, waitForShell, shot } from './helpers';

type Role = 'admin' | 'viewer' | 'manager' | 'operator';
async function go(page: Page, path: string, role: Role = 'admin') {
  await signedInAs(page, role);
  await page.goto(path);
  await waitForShell(page);
}
const nav = (page: Page) => page.getByRole('navigation');

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('Overview: số liệu mock từ API, tile là link tới danh sách, có link nhanh theo quyền', async ({
  page,
}) => {
  await go(page, '/');
  await expect(page.getByRole('heading', { level: 1, name: 'Tổng quan' })).toBeVisible();
  // V2: ô số màu (số trước, nhãn sau); ô Đã khóa/Ngừng bán mở danh sách đã lọc.
  await expect(page.getByRole('link', { name: /1\.?204.*Người dùng/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /134.*Đã khóa/ })).toHaveAttribute(
    'href',
    '/users?f.status=locked',
  );
  await expect(page.getByRole('link', { name: /^320.*Sản phẩm/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^32.*Ngừng bán/ })).toBeVisible();
  await page.getByRole('link', { name: 'Thêm người dùng' }).click(); // quick action từ manifest Users
  await expect(page).toHaveURL(/\/users\/new$/);
});

test('Overview theo quyền: Viewer thấy số liệu nhưng không có link nhanh tạo người dùng', async ({
  page,
}) => {
  await go(page, '/', 'viewer');
  await expect(page.getByRole('link', { name: /1\.?204.*Người dùng/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Thêm người dùng' })).toHaveCount(0);
});

test('AC-17: Products và Settings có trong menu mà không sửa shell; Viewer thấy Products nhưng không thấy Settings', async ({
  page,
}) => {
  await go(page, '/');
  await expect(nav(page).getByRole('link', { name: 'Sản phẩm' })).toBeVisible();
  await expect(nav(page).getByRole('link', { name: 'Cài đặt' })).toBeVisible();
  await go(page, '/', 'viewer');
  await expect(nav(page).getByRole('link', { name: 'Sản phẩm' })).toBeVisible();
  await expect(nav(page).getByRole('link', { name: 'Cài đặt' })).toHaveCount(0);
  await page.goto('/settings');
  await expect(page.getByText('Bạn không có quyền truy cập trang này.')).toBeVisible();
});

test('Products: danh sách server-side, SKU giữ số 0 đầu, giá decimal chuỗi, lọc và sort toàn query', async ({
  page,
}) => {
  await go(page, '/products');
  await expect(page.getByRole('cell', { name: '00000014' })).toBeVisible(); // SKU giữ số 0 đầu
  await expect(page.getByText('Hiển thị 1–25 trên 320')).toBeVisible();
  await page.getByRole('main').getByRole('searchbox').fill('00012345');
  await expect(page.getByRole('cell', { name: '00012345' })).toBeVisible();
  await expect(page.getByRole('cell', { name: '128.450' })).toBeVisible(); // decimal chuỗi nguyên văn
  await page.getByRole('main').getByRole('searchbox').fill('');
  await expect(page.getByText('Hiển thị 1–25 trên 320')).toBeVisible();
  // Lưới có ô chọn từ khi thêm thao tác hàng loạt (nhãn "Chọn hàng <tên>"), nên chỉ lấy ô bắt đầu bằng tên.
  await expect(page.getByRole('cell', { name: /^業務用ラベルプリンター/ })).toBeVisible();
  await page.getByRole('combobox', { name: 'Trạng thái' }).click();
  await page.getByRole('option', { name: 'Ngừng bán' }).click();
  await expect(page.getByText('Hiển thị 1–25 trên 32')).toBeVisible();
  await expect(page.getByText('Đang bán')).toHaveCount(0);
  await page.getByRole('columnheader', { name: 'Đơn giá' }).getByRole('button').click();
  await page.getByRole('columnheader', { name: 'Đơn giá' }).getByRole('button').click(); // giảm dần
  await expect(page.getByRole('columnheader', { name: 'Đơn giá' })).toHaveAttribute(
    'aria-sort',
    'descending',
  );
  await expect(page.getByRole('button', { name: 'Khóa', exact: true })).toHaveCount(0); // chỉ đọc, không bulk
});

test('Settings: đổi theme áp ngay không reload; đổi ngôn ngữ; mật độ mặc định áp cho grid chưa tự chọn', async ({
  page,
}) => {
  await go(page, '/settings');
  let reloads = 0;
  page.on('framenavigated', (f) => f === page.mainFrame() && reloads++);
  await page.getByRole('radio', { name: 'Tối' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('radio', { name: 'Sáng' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(reloads).toBe(0);

  await page.getByRole('radio', { name: 'Gọn' }).click();
  await page.goto('/users');
  await expect(page.getByRole('cell', { name: '0000021813' })).toBeVisible();
  const h = await page
    .getByRole('row')
    .nth(1)
    .evaluate((el) => el.getBoundingClientRect().height);
  expect(h).toBeLessThanOrEqual(33); // compact 32px (+ viền)
  // chọn mật độ riêng ở grid thì không bị Settings ghi đè
  await page.getByRole('combobox', { name: 'Mật độ hàng' }).click();
  await page.getByRole('option', { name: 'Thoáng' }).click();
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Gọn' }).click();
  await page.goto('/users');
  await expect(page.getByRole('combobox', { name: 'Mật độ hàng' })).toContainText('Thoáng');

  await page.goto('/settings');
  await page.getByRole('radio', { name: 'English' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  await expect(nav(page).getByRole('link', { name: 'Products' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible(); // lưu preference
});

for (const [name, path] of [
  ['overview', '/'],
  ['products', '/products'],
  ['settings', '/settings'],
] as const) {
  for (const [size, vp] of [
    ['desktop', { width: 1440, height: 900 }],
    ['tablet', { width: 1024, height: 768 }],
    ['mobile', { width: 390, height: 844 }],
  ] as const) {
    for (const scheme of ['light', 'dark'] as const) {
      test(`đối chiếu ${name} ${size} ${scheme}: axe, console, không tràn ngang`, async ({
        page,
      }) => {
        const errors: string[] = [];
        page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
        page.on('pageerror', (e) => errors.push(String(e)));
        await page.setViewportSize(vp);
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
        await go(page, path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        if (name === 'overview')
          await expect(page.getByRole('link', { name: /^320.*Sản phẩm/ })).toBeVisible();
        if (name === 'products')
          await expect(page.getByRole('cell', { name: '00000014' })).toBeVisible();
        const { violations } = await new AxeBuilder({ page })
          .disableRules(['page-has-heading-one'])
          .analyze();
        expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual(
          [],
        );
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          ),
        ).toBe(0);
        expect(errors).toEqual([]);
        await shot(page, { path: `docs/evidence/step-12/${name}-${size}-${scheme}.png` });
      });
    }
  }
}
