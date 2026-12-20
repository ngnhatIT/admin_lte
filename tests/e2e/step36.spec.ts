// Bước 36: thông báo, tìm kiếm toàn cục, Yêu thích/Gần đây (design §5.5).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { shot, signedInAs, waitForShell } from './helpers';

async function go(page: Page, path: string, role: 'admin' | 'viewer' = 'admin') {
  await signedInAs(page, role);
  await page.goto(path);
  await waitForShell(page);
}
const axeClean = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
};
const bell = (page: Page) => page.getByRole('banner').getByRole('button', { name: /^Thông báo/ });
const sidebar = (page: Page) => page.getByRole('navigation', { name: 'Điều hướng chính' });

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('thông báo: chuông có số chưa đọc; mở xem 10 mới nhất; đánh dấu tất cả → hết số; trang /notifications lọc được', async ({
  page,
}) => {
  await go(page, '/');
  await expect(bell(page)).toHaveAccessibleName(/chưa đọc/);
  await bell(page).click();
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('menuitem').first()).toBeVisible();
  await axeClean(page);
  await shot(page, { path: 'docs/evidence/step-36/bell-desktop-light.png' });
  await menu.getByRole('menuitem', { name: 'Đánh dấu tất cả đã đọc' }).click();
  await expect(bell(page)).toHaveAccessibleName('Thông báo');
  await bell(page).click();
  await page.getByRole('menuitem', { name: 'Xem tất cả thông báo' }).click();
  await expect(page).toHaveURL(/\/notifications$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Thông báo' })).toBeVisible();
  await page.getByRole('radio', { name: 'Chưa đọc' }).click();
  await expect(page.getByText('Không có thông báo nào ở mục này.')).toBeVisible();
  await axeClean(page);
});

test('thông báo: Viewer có chuông nhưng không có thông báo quản trị', async ({ page }) => {
  await go(page, '/', 'viewer');
  await expect(bell(page)).toHaveAccessibleName('Thông báo');
  await bell(page).click();
  await expect(page.getByRole('menuitem', { name: 'Không có thông báo.' })).toBeVisible();
});

test('tìm kiếm: Enter ở header mở /search?q=, nhóm theo loại, không dấu khớp có dấu, mở được chi tiết', async ({
  page,
}) => {
  await go(page, '/');
  await page
    .getByRole('banner')
    .getByRole('textbox', { name: 'Tìm trong hệ thống' })
    .fill('nguyen');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/search\?q=nguyen$/);
  const users = page.getByRole('region', { name: /^Người dùng/ });
  await expect(users.getByRole('link').first()).toBeVisible();
  await axeClean(page);
  await shot(page, { path: 'docs/evidence/step-36/search-desktop-light.png' });
  await users.getByRole('link', { name: /^Xem tất cả \d+ Người dùng$/ }).click();
  await expect(page).toHaveURL(/\/users\?q=nguyen/);
  // q chỉ nằm trên URL, không vào storage (SEC-01).
  const stored = await page.evaluate(() =>
    [...Object.values(localStorage), ...Object.values(sessionStorage)].join('|'),
  );
  expect(stored).not.toContain('nguyen');
});

test('tìm kiếm: Viewer không thấy nhóm Vai trò; không có kết quả thì báo', async ({ page }) => {
  await go(page, '/search?q=Qu%E1%BA%A3n', 'viewer');
  await expect(page.getByRole('region', { name: /^Vai trò/ })).toHaveCount(0);
  await page.goto('/search?q=zzzzqqq');
  await expect(page.getByText('Không có kết quả cho "zzzzqqq".')).toBeVisible();
});

test('yêu thích/gần đây: mở chi tiết → Gần đây; bấm sao → Yêu thích; chỉ lưu loại + ID; xóa bản ghi → mục biến mất', async ({
  page,
}) => {
  await go(page, '/users/u30');
  const name = (await page.getByRole('heading', { level: 1 }).innerText()).trim();
  await expect(
    sidebar(page).getByRole('group', { name: 'Gần đây' }).getByRole('link', { name }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Thêm vào yêu thích' }).click();
  await expect(page.getByRole('button', { name: 'Bỏ khỏi yêu thích' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(
    sidebar(page).getByRole('group', { name: 'Yêu thích' }).getByRole('link', { name }),
  ).toBeVisible();
  const stored = await page.evaluate(() => localStorage.getItem('eaf.shortcuts.a1'));
  expect(stored).not.toContain(name); // không lưu tên (WS-11/SEC-01)
  expect(JSON.parse(stored!)).toMatchObject({ favorites: [{ type: 'users', id: 'u30' }] });
  // Bảng lệnh có mục yêu thích.
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox', { name: 'Đi tới trang' }).fill(name.slice(0, 6));
  await expect(page.getByRole('option', { name: new RegExp(`${name}.*Yêu thích`) })).toBeVisible();
  await page.keyboard.press('Escape');
  // Xóa bản ghi → mục không còn ở sidebar và bị dọn khỏi storage.
  await page.getByRole('button', { name: 'Xóa', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('textbox').fill('0000000030');
  await page.getByRole('button', { name: 'Xóa người dùng', exact: true }).click();
  await expect(page).toHaveURL(/\/users$/);
  await page.reload();
  await waitForShell(page);
  await expect(sidebar(page).getByRole('link', { name })).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('eaf.shortcuts.a1')))
    .not.toContain('u30');
});

for (const [size, vp] of [
  ['tablet', { width: 1024, height: 768 }],
  ['mobile', { width: 390, height: 844 }],
] as const) {
  test(`header có chuông ở ${size}: không tràn ngang, axe sạch`, async ({ page }) => {
    await page.setViewportSize(vp);
    await go(page, '/');
    await expect(bell(page)).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
    await axeClean(page);
    await shot(page, { path: `docs/evidence/step-36/header-${size}-light.png` });
  });
}
