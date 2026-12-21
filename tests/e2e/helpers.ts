import { expect, type Page } from '@playwright/test';

/** Mã tài khoản mock (src/mocks/fixtures/accounts.ts). */
export const ACCOUNT = { admin: 'a1', manager: 'a2', operator: 'a3', viewer: 'a4' } as const;

/**
 * Mồi "cookie session của backend mock" trước khi trang tải, để các test không liên quan
 * đến đăng nhập khỏi phải đi qua form. Luồng đăng nhập thật được kiểm trong auth.spec.ts.
 */
export async function signedInAs(page: Page, role: keyof typeof ACCOUNT = 'admin') {
  await page.addInitScript((id) => localStorage.setItem('eaf.mock.session', id), ACCOUNT[role]);
}

export async function waitForShell(page: Page) {
  await expect(page.getByRole('banner')).toBeVisible();
}

/** Đăng xuất qua menu người dùng ở header (V2). */
export async function signOut(page: Page) {
  // Menu người dùng là menu cuối của header (trước nó là chuông thông báo).
  await page.getByRole('banner').locator('[aria-haspopup="menu"]').last().click();
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click();
}

/** Ảnh bằng chứng chỉ chụp trên Chromium để các trình duyệt khác không ghi đè `docs/evidence`. */
export const shot = (page: Page, options: Parameters<Page['screenshot']>[0]) =>
  page.context().browser()?.browserType().name() === 'chromium'
    ? page.screenshot(options)
    : Promise.resolve(undefined);

/**
 * Phím Tab của người dùng bàn phím. Safari trên macOS mặc định chỉ Tab qua ô nhập; nút và link cần Option+Tab
 * (tùy chọn "Press Tab to highlight each item"), nên WebKit trên macOS dùng Alt+Tab.
 */
export const tabKey = (page: Page) =>
  page.context().browser()?.browserType().name() === 'webkit' && process.platform === 'darwin'
    ? 'Alt+Tab'
    : 'Tab';

/**
 * Chi tiết Users: Nhân bản và Xóa nằm trong menu "Thao tác khác" (R-06, đợt hoàn thiện MVP mục 11);
 * trước đó là hai nút ngang hàng ở đầu trang nên các test bấm thẳng phải đi qua menu.
 */
export async function userMoreAction(page: Page, name: 'Nhân bản' | 'Xóa') {
  await page.getByRole('button', { name: 'Thao tác khác' }).click();
  await page.getByRole('menuitem', { name, exact: true }).click();
}
