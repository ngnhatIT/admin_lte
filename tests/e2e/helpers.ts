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
