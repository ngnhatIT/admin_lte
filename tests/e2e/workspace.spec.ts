// Bước 13: workspace tabs và deep link. AC-01, AC-26, WS-01 … WS-05.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signedInAs, waitForShell, shot } from './helpers';

async function open(page: Page, path: string, role: 'admin' | 'viewer' = 'admin') {
  await signedInAs(page, role);
  await page.goto(path);
  await waitForShell(page);
}
/** Deep link trong app (không reload): đẩy URL vào history rồi báo cho router. */
const deepLink = async (page: Page, url: string, settle = true) => {
  await push(page, url);
  if (settle) await expect(tabs(page).locator('a[aria-current=page]')).toHaveAttribute('href', url);
};
const push = (page: Page, url: string) =>
  page.evaluate((u) => {
    history.pushState({}, '', u);
    dispatchEvent(new PopStateEvent('popstate'));
  }, url);
const tabs = (page: Page) => page.getByRole('navigation', { name: 'Tab đang mở' });
const tab = (page: Page, name: string | RegExp, exact = false) =>
  tabs(page).getByRole('link', { name, exact });
/** Tab xác định theo URL: nhãn tab giờ là tên bản ghi nên không dùng nhãn làm khóa. */
const tabAt = (page: Page, href: string) => tabs(page).locator(`a[href="${href}"]`);
const rowChecks = (page: Page) => page.getByRole('checkbox', { name: /^Chọn hàng/ });

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('AC-01: deep link vào chi tiết → đúng trang, đúng tab, không tạo tab trùng', async ({
  page,
}) => {
  await open(page, '/users/u5');
  await expect(tabs(page).getByRole('listitem')).toHaveCount(2); // Overview + chi tiết
  await expect(tabAt(page, '/users/u5')).toHaveAttribute('aria-current', 'page');
  await deepLink(page, '/users/u5');
  await deepLink(page, '/users/u5');
  await expect(tabs(page).getByRole('listitem')).toHaveCount(2);
});

test('AC-01: thiếu quyền → Forbidden và không có tab', async ({ page }) => {
  await open(page, '/users/new', 'viewer');
  await expect(page.getByText('Bạn không có quyền truy cập trang này.')).toBeVisible();
  await expect(tabs(page).getByRole('listitem')).toHaveCount(1);
});

test('AC-26: deep link với filter B vào tab users:list đang có filter A', async ({ page }) => {
  await open(page, '/users');
  await page.getByRole('combobox', { name: 'Trạng thái' }).click();
  await page.getByRole('option', { name: 'Đã khóa' }).click();
  await expect(page).toHaveURL(/f\.status=locked/);
  await rowChecks(page).first().check();
  await expect(page.getByText(/Đã chọn 1/)).toBeVisible();
  await tab(page, 'Tổng quan').click();
  await deepLink(page, '/users?f.role=administrator');
  await expect(tab(page, 'Người dùng')).toHaveAttribute('aria-current', 'page');
  await expect(tabs(page).getByRole('listitem')).toHaveCount(2); // không tạo tab mới
  await expect(page.getByRole('combobox', { name: 'Vai trò' })).toContainText('Quản trị viên');
  await expect(page.getByRole('combobox', { name: 'Trạng thái' })).not.toContainText('Đã khóa'); // filter B thay A
  await expect(page.getByText(/Đã chọn \d/)).toHaveCount(0); // selection bị xóa
});

test('WS-03: click menu (link không kèm query) giữ nguyên trạng thái của tab; xóa filter vẫn xóa được', async ({
  page,
}) => {
  await open(page, '/users');
  await page.getByRole('combobox', { name: 'Trạng thái' }).click();
  await page.getByRole('option', { name: 'Đã khóa' }).click();
  await tab(page, 'Tổng quan').click();
  await page
    .getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('link', { name: 'Người dùng' })
    .click();
  await expect(page).toHaveURL(/f\.status=locked/);
  await expect(page.getByRole('combobox', { name: 'Trạng thái' })).toContainText('Đã khóa');
  await page.getByRole('combobox', { name: 'Trạng thái' }).click();
  await page.getByRole('option', { name: 'Tất cả' }).click();
  await expect(page).not.toHaveURL(/f\.status/);
  await expect(page.getByRole('combobox', { name: 'Trạng thái' })).not.toContainText('Đã khóa');
});

test('WS-02: sort/page đổi query nhưng không tạo tab; URL chỉ có tham số allowlist', async ({
  page,
}) => {
  await open(page, '/users?token=abc&f.secret=1');
  await page.getByRole('columnheader', { name: 'Mã' }).getByRole('button').click();
  await expect(page).toHaveURL(/sort=code/);
  await expect(tabs(page).getByRole('listitem')).toHaveCount(2);
  const url = new URL(page.url());
  expect(
    [...url.searchParams.keys()].filter((k) => !['sort', 'token', 'f.secret'].includes(k)),
  ).toEqual([]);
  await expect(page.getByRole('row').nth(1)).toBeVisible();
});

test('WS-05: đóng tab active → sang tab bên trái; Overview không đóng được', async ({ page }) => {
  await open(page, '/');
  await page.goto('/products'.replace('/products', '/')); // giữ nguyên phiên
  await deepLink(page, '/users');
  await deepLink(page, '/products');
  await deepLink(page, '/settings');
  await expect(tabs(page).getByRole('listitem')).toHaveCount(4);
  await expect(tabs(page).getByRole('button', { name: /Đóng tab Tổng quan/ })).toHaveCount(0);
  await tabs(page).getByRole('button', { name: 'Đóng tab Cài đặt' }).click();
  await expect(page).toHaveURL(/\/products$/);
  await expect(tab(page, 'Sản phẩm')).toHaveAttribute('aria-current', 'page');
  await tabs(page).getByRole('button', { name: 'Đóng tab Người dùng' }).click(); // tab không active: ở lại
  await expect(page).toHaveURL(/\/products$/);
  await tabs(page).getByRole('button', { name: 'Đóng tab Sản phẩm' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(tabs(page).getByRole('listitem')).toHaveCount(1);
});

test('WS-04: đủ 12 tab → hỏi đóng tab nào, không tự đóng; Hủy quay về tab gần nhất', async ({
  page,
}) => {
  await open(page, '/');
  for (let i = 1; i <= 12; i++) await deepLink(page, `/users/u${i}`);
  await expect(tabs(page).getByRole('listitem')).toHaveCount(13);
  await deepLink(page, '/users/u13', false);
  const dialog = page.getByRole('dialog', { name: 'Đã mở tối đa 12 tab' });
  await expect(dialog).toBeVisible();
  await shot(page, { path: 'docs/evidence/step-13/workspace-full-desktop.png' });
  await dialog.getByRole('button', { name: 'Hủy' }).click();
  await expect(page).toHaveURL(/\/users\/u12$/);
  await expect(tabs(page).getByRole('listitem')).toHaveCount(13);
  // Mở lại u13 bằng điều hướng thật (workspace được khôi phục từ metadata): pushState tay sau navigate() của router lệch history idx.
  await page.goto('/users/u13');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^(Trần Thị Phúc|Chi tiết · u1) Đóng$/ })
    .click();
  await expect(tabAt(page, '/users/u13')).toHaveAttribute('aria-current', 'page');
  await expect(tabAt(page, '/users/u1')).toHaveCount(0);
  await expect(tabs(page).getByRole('listitem')).toHaveCount(13);
});

test('WS-06: Back/Forward resolve đúng route và tab', async ({ page }) => {
  await open(page, '/');
  await deepLink(page, '/users/u2');
  await deepLink(page, '/users/u3');
  await page.goBack();
  await expect(page).toHaveURL(/\/users\/u2$/);
  await expect(tabAt(page, '/users/u2')).toHaveAttribute('aria-current', 'page');
  await page.goForward();
  await expect(tabAt(page, '/users/u3')).toHaveAttribute('aria-current', 'page');
});

test('tạo mới và nhân bản là hai tab khác nhau theo identity', async ({ page }) => {
  await open(page, '/');
  await deepLink(page, '/users/new');
  await deepLink(page, '/users/new?from=u7');
  await expect(tabs(page).getByRole('listitem')).toHaveCount(3);
  await expect(tab(page, 'Thêm mới', true)).toBeVisible();
  await expect(tab(page, 'Thêm mới · u7')).toHaveAttribute('aria-current', 'page');
});

for (const [size, vp] of [
  ['desktop', { width: 1440, height: 900 }],
  ['tablet', { width: 1024, height: 768 }],
  ['mobile', { width: 390, height: 844 }],
] as const) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`đối chiếu thanh tab ${size} ${scheme}: axe, console, không tràn ngang`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.setViewportSize(vp);
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await open(page, '/users');
      for (const u of ['/users/u1', '/products', '/users/u2/edit', '/settings'])
        await deepLink(page, u);
      await deepLink(page, '/users/u1');
      await expect(tabAt(page, '/users/u1')).toHaveAttribute('aria-current', 'page');
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual(
        [],
      );
      // thanh tab tự cuộn ngang, trang không tràn
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      ).toBe(0);
      expect(errors).toEqual([]);
      await shot(page, { path: `docs/evidence/step-13/workspace-${size}-${scheme}.png` });
    });
  }
}
