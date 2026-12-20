// Bước 37: Báo cáo, Hồ sơ v2 (ảnh đại diện, hoạt động), tab ở chi tiết Người dùng (design §5.4, §5.5).
import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { shot, signedInAs, waitForShell } from './helpers';

type Role = 'admin' | 'manager' | 'viewer';
async function go(page: Page, path: string, role: Role = 'admin') {
  await signedInAs(page, role);
  await page.goto(path);
  await waitForShell(page);
}
const axeClean = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
};
const nav = (page: Page) => page.getByRole('navigation', { name: 'Điều hướng chính' });
// PNG 1×1 hợp lệ.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('báo cáo: mở từ menu, đổi kỳ lên URL, có 3 biểu đồ và bảng số liệu, xuất CSV có BOM + nhãn MOCK', async ({
  page,
}) => {
  await go(page, '/');
  await nav(page).getByRole('link', { name: 'Báo cáo' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Báo cáo' })).toBeVisible();
  for (const name of ['Người dùng mới', 'Sản phẩm theo danh mục', 'Thao tác theo loại'])
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
  await page.getByRole('radio', { name: 'Năm nay' }).click();
  await expect(page).toHaveURL(/\/reports\?period=year$/);
  const table = page.getByRole('table', { name: 'Số liệu' });
  await expect(
    table.getByRole('row', { name: /Sản phẩm theo trạng thái.*Ngừng bán.*32/ }),
  ).toBeVisible();
  await axeClean(page);
  await shot(page, { path: 'docs/evidence/step-37/reports-desktop-light.png', fullPage: true });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Xuất CSV' }).click(),
  ]);
  const csv = await readFile((await download.path())!, 'utf8');
  expect(
    csv.startsWith('\uFEFFMOCK DATA — không dùng cho nghiệp vụ\r\nChỉ số,Nhóm,Giá trị\r\n'),
  ).toBe(true);
  expect(csv).toContain('Sản phẩm theo trạng thái,Ngừng bán,32');
});

test('báo cáo: Viewer không có mục menu và vào URL bị chặn; Manager xem được', async ({ page }) => {
  await go(page, '/reports', 'viewer');
  await expect(nav(page).getByRole('link', { name: 'Báo cáo' })).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Báo cáo' })).toHaveCount(0);
  await go(page, '/reports', 'manager');
  await expect(page.getByRole('heading', { level: 1, name: 'Báo cáo' })).toBeVisible();
});

test('hồ sơ: tải ảnh PNG → hiện ở hồ sơ và header; file sai loại hoặc > 1 MB bị từ chối; gỡ ảnh', async ({
  page,
}) => {
  await go(page, '/account');
  const file = page.locator('input[type=file]');
  await file.setInputFiles({ name: 'a.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') });
  await expect(page.getByText('Chỉ nhận ảnh PNG hoặc JPEG.')).toBeVisible();
  await file.setInputFiles({
    name: 'big.png',
    mimeType: 'image/png',
    buffer: Buffer.concat([PNG, Buffer.alloc(1024 * 1024)]),
  });
  await expect(page.getByText('Ảnh vượt quá 1 MB.')).toBeVisible();
  await file.setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByRole('button', { name: 'Đổi ảnh' })).toBeVisible();
  await expect(page.getByRole('banner').locator('img[data-avatar]')).toHaveCount(1);
  await axeClean(page);
  await shot(page, { path: 'docs/evidence/step-37/account-desktop-light.png' });
  await page.getByRole('button', { name: 'Gỡ ảnh' }).click();
  await expect(page.getByRole('button', { name: 'Tải ảnh đại diện' })).toBeVisible();
});

test('hồ sơ: tab Hoạt động của tôi chỉ có sự kiện của mình; tab Quyền liệt kê quyền', async ({
  page,
}) => {
  await go(page, '/account', 'viewer');
  await page.getByRole('tab', { name: 'Hoạt động của tôi' }).click();
  const panel = page.getByRole('tabpanel', { name: 'Hoạt động của tôi' });
  await expect(panel.getByRole('listitem').first()).toBeVisible();
  for (const text of await panel.getByRole('listitem').allInnerTexts())
    expect(text).toContain('Lê Chỉ Xem');
  await page.getByRole('tab', { name: 'Quyền' }).click();
  await expect(page.getByRole('tabpanel', { name: 'Quyền' })).toContainText('Xem');
});

test('chi tiết người dùng: tab bằng bàn phím; Hoạt động theo đúng bản ghi; Quyền theo vai trò; Viewer chỉ có Thông tin', async ({
  page,
}) => {
  await go(page, '/users/u5');
  const info = page.getByRole('tab', { name: 'Thông tin' });
  await info.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Hoạt động' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.keyboard.press('End');
  await expect(page.getByRole('tabpanel', { name: 'Quyền' })).toContainText(/Xem/);
  await axeClean(page);
  await shot(page, { path: 'docs/evidence/step-37/user-detail-tabs-desktop-light.png' });
  await go(page, '/users/u5', 'viewer');
  await expect(page.getByRole('tab')).toHaveCount(1);
});

test('mobile 390px: Báo cáo và Hồ sơ không tràn ngang', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['/reports', '/account']) {
    await go(page, path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
  }
});
