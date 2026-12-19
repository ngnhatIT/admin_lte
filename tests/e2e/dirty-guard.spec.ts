// Bước 14: dirty guard, tab dirty luôn mounted, khôi phục an toàn. AC-10, AC-11, WS-05/06/09/10/11/12, FM-19.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signedInAs, waitForShell, shot } from './helpers';

async function open(page: Page, path: string, role: 'admin' | 'viewer' = 'admin') {
  await signedInAs(page, role);
  await page.goto(path);
  await waitForShell(page);
}
const push = (page: Page, url: string) =>
  page.evaluate((u) => {
    history.pushState({}, '', u);
    dispatchEvent(new PopStateEvent('popstate'));
  }, url);
const tabs = (page: Page) => page.getByRole('navigation', { name: 'Tab đang mở' });
/** Tab xác định theo URL: nhãn tab giờ là tên bản ghi nên không dùng nhãn làm khóa. */
const tabAt = (page: Page, href: string) => tabs(page).locator(`a[href="${href}"]`);
const closeAt = (page: Page, href: string) =>
  tabs(page)
    .getByRole('listitem')
    .filter({ has: page.locator(`a[href="${href}"]`) })
    .getByRole('button', { name: /^Đóng tab/ });
const active = (page: Page) => tabs(page).locator('a[aria-current=page]');
const link = async (page: Page, url: string) => {
  await push(page, url);
  await expect(active(page)).toHaveAttribute('href', url);
};
const nameField = (page: Page) => page.getByLabel(/^Họ tên/);
const guard = (page: Page) => page.getByRole('alertdialog', { name: 'Bạn có thay đổi chưa lưu' });
const beforeUnloadPrevented = (page: Page) =>
  page.evaluate(() => {
    const e = new Event('beforeunload', { cancelable: true });
    dispatchEvent(e);
    return e.defaultPrevented;
  });

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('AC-10: chuyển tab giữ nguyên draft (tab dirty luôn mounted), WS-12 cảnh báo khi refresh', async ({
  page,
}) => {
  await open(page, '/users/u3/edit');
  await nameField(page).fill('Tên đang gõ dở');
  expect(await beforeUnloadPrevented(page)).toBe(true);
  await link(page, '/products');
  await expect(page.getByRole('heading', { level: 1, name: 'Sản phẩm' })).toBeVisible();
  await tabAt(page, '/users/u3/edit').click();
  await expect(nameField(page)).toHaveValue('Tên đang gõ dở');
  await page.getByRole('link', { name: 'Hủy' }).click(); // Hủy khi dirty cũng qua guard
  await expect(guard(page)).toBeVisible();
});

test('AC-10: đóng tab dirty → guard; Tiếp tục giữ nguyên, Bỏ thay đổi đóng tab', async ({
  page,
}) => {
  await open(page, '/users/u3/edit');
  await nameField(page).fill('Bản nháp');
  await closeAt(page, '/users/u3/edit').click();
  await expect(guard(page)).toBeVisible();
  await expect(guard(page)).not.toContainText('u3'); // tên người trong tab, không phải mã
  await shot(page, { path: 'docs/evidence/step-14/guard-desktop.png' });
  await guard(page).getByRole('button', { name: 'Tiếp tục chỉnh sửa' }).click();
  await expect(guard(page)).toHaveCount(0);
  await expect(nameField(page)).toHaveValue('Bản nháp');
  await closeAt(page, '/users/u3/edit').click();
  await guard(page).getByRole('button', { name: 'Bỏ thay đổi' }).click();
  await expect(tabAt(page, '/users/u3/edit')).toHaveCount(0);
  expect(await beforeUnloadPrevented(page)).toBe(false);
});

test('FM-19: "Lưu và đóng" chỉ đóng sau khi server xác nhận đã lưu', async ({ page }) => {
  await open(page, '/users/u4/edit');
  await nameField(page).fill('Đã sửa bằng Lưu và đóng');
  await closeAt(page, '/users/u4/edit').click();
  await guard(page).getByRole('button', { name: 'Lưu và đóng' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Đã sửa bằng Lưu và đóng' }),
  ).toBeVisible();
  await expect(tabAt(page, '/users/u4/edit')).toHaveCount(0);
});

test('FM-19: Lưu và đóng thất bại (email trùng) → không đóng, đưa về tab để xem lỗi, draft còn', async ({
  page,
}) => {
  await open(page, '/users/u4/edit');
  await page.getByLabel(/^Mã/).fill('0000021813'); // mã của người dùng khác
  await closeAt(page, '/users/u4/edit').click();
  await guard(page).getByRole('button', { name: 'Lưu và đóng' }).click();
  await expect(tabAt(page, '/users/u4/edit')).toBeVisible();
  await expect(page.getByLabel(/^Mã/)).toHaveValue('0000021813');
  await expect(page.getByLabel(/^Mã/)).toHaveAccessibleDescription(/Mã đã tồn tại/);
});

test('WS-06: Back khi form dirty bị guard; Tiếp tục ở lại, Bỏ thay đổi mới rời đi', async ({
  page,
}) => {
  await open(page, '/users/u3');
  await page.getByRole('link', { name: 'Sửa', exact: true }).click();
  await expect(nameField(page)).toBeVisible();
  await nameField(page).fill('Nháp trước khi Back');
  await page.goBack();
  await expect(guard(page)).toBeVisible();
  await guard(page).getByRole('button', { name: 'Tiếp tục chỉnh sửa' }).click();
  await expect(page).toHaveURL(/\/users\/u3\/edit$/);
  await expect(nameField(page)).toHaveValue('Nháp trước khi Back');
  await page.goBack();
  await guard(page).getByRole('button', { name: 'Bỏ thay đổi' }).click();
  await expect(page).toHaveURL(/\/users\/u3$/);
});

test('WS-09: tab có mutation chưa rõ kết quả không đóng được', async ({ page }) => {
  await open(page, '/users/new?mock.unknown=1&mock.timeoutMs=800');
  await page.getByLabel(/^Mã/).fill('0000777771');
  await nameField(page).fill('Pending Case');
  await page.getByLabel(/^Email/).fill('pending@eaf-demo.vn');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Chưa xác định được kết quả')).toBeVisible({ timeout: 8000 });
  await tabs(page)
    .getByRole('button', { name: /Đóng tab Thêm mới/ })
    .click();
  const d = page.getByRole('alertdialog', { name: 'Chưa thể đóng' });
  await expect(d).toBeVisible();
  await expect(d.getByRole('button', { name: 'Bỏ thay đổi' })).toHaveCount(0);
  await d.getByRole('button', { name: 'Đã hiểu' }).click();
  await expect(tabs(page).getByRole('link', { name: /Thêm mới/ })).toBeVisible();
  expect(await beforeUnloadPrevented(page)).toBe(true);
});

test('WS-10: tab dirty không bị unmount dù mở rất nhiều tab; tab sạch bị giới hạn mounted', async ({
  page,
}) => {
  await open(page, '/users/u3/edit');
  await nameField(page).fill('Giữ mãi');
  for (let i = 10; i < 20; i++) await link(page, `/users/u${i}`);
  const mounted = await page.locator('main > div').count();
  expect(mounted).toBeLessThanOrEqual(7); // N=6 tab sạch + 1 tab dirty (+ Overview cố định tính trong N)
  await tabAt(page, '/users/u3/edit').click();
  await expect(nameField(page)).toHaveValue('Giữ mãi');
});

test('AC-11 / WS-11: refresh khôi phục tab có quyền, không khôi phục draft, không lưu tham số lạ', async ({
  page,
}) => {
  page.on('dialog', (d) => void d.accept()); // beforeunload khi còn draft
  await open(page, '/users?token=abc&f.status=locked');
  await link(page, '/users/u2/edit');
  await nameField(page).fill('Draft nhạy cảm 123');
  const stored = await page.evaluate(() => sessionStorage.getItem('eaf.workspace') ?? '');
  expect(stored).not.toContain('Draft nhạy cảm');
  expect(stored).not.toContain('token');
  await page.reload();
  await waitForShell(page);
  await expect(tabAt(page, '/users/u2/edit')).toHaveAttribute('aria-current', 'page');
  await expect(nameField(page)).not.toHaveValue('Draft nhạy cảm 123'); // draft không được khôi phục
  await expect(tabs(page).getByRole('link', { name: 'Người dùng' })).toHaveAttribute(
    'href',
    /f\.status=locked/,
  );
  await shot(page, { path: 'docs/evidence/step-14/restore-desktop.png' });
});

test('AC-11: tab không còn quyền không được khôi phục', async ({ page }) => {
  await open(page, '/', 'viewer');
  await page.evaluate(() => {
    const s = JSON.parse(sessionStorage.getItem('eaf.workspace') ?? '{}');
    s.tabs = [
      { identity: 'settings:main', url: '/settings' },
      { identity: 'users:detail:u1', url: '/users/u1' },
      { identity: 'users:create', url: '/users/new' },
    ];
    sessionStorage.setItem('eaf.workspace', JSON.stringify(s));
  });
  await page.reload();
  await waitForShell(page);
  await expect(tabAt(page, '/users/u1')).toBeVisible();
  await expect(tabs(page).getByRole('link', { name: 'Cài đặt' })).toHaveCount(0);
  await expect(tabs(page).getByRole('link', { name: /Thêm mới/ })).toHaveCount(0);
});

for (const [size, vp] of [
  ['tablet', { width: 1024, height: 768 }],
  ['mobile', { width: 390, height: 844 }],
] as const) {
  test(`guard ${size}: axe, console, không tràn ngang`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.setViewportSize(vp);
    await open(page, '/users/u3/edit');
    await nameField(page).fill('Responsive');
    await closeAt(page, '/users/u3/edit').click();
    await expect(guard(page)).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBe(0);
    await shot(page, { path: `docs/evidence/step-14/guard-${size}.png` });
    expect(errors).toEqual([]);
  });
}
